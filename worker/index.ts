import Stripe from "stripe";
import { fulfillmentIssues } from "../shared/fulfillment";
import {
  body,
  readText,
  database,
  HttpError,
  json,
  sameOrigin,
  text,
  type Env,
  type Order,
} from "./types";
import { login, logout, rateLimit, requireAdmin } from "./security";
import { getOrder, reserveOrder, releaseReservation } from "./repository";
import {
  applySession,
  checkoutConfigured,
  client,
  createCheckout,
  processEvent,
  reconcile,
  stripeFactory,
  type StripeFactory,
} from "./billing";
function email(value: unknown) {
  const v = text(value, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
    throw new HttpError(400, "Enter a valid email address for your receipt.");
  return v;
}
async function beginCheckout(
  request: Request,
  env: Env,
  kind: "pin" | "donation",
  factory: StripeFactory,
) {
  sameOrigin(request, env);
  await rateLimit(request, env, "checkout", 12, 600);
  const data = await body(request),
    contact = email(data.email),
    requestKey = text(data.idempotencyKey, 80);
  if (!/^[a-zA-Z0-9_-]{16,80}$/.test(requestKey))
    throw new HttpError(400, "Refresh the page and try again.");
  let quantity = 1,
    amount = 0,
    frequency: Order["frequency"] = "One time";
  if (kind === "pin") {
    quantity = Number(data.quantity);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100000)
      throw new HttpError(400, "Choose a valid quantity.");
    const product = await database(env)
      .prepare("SELECT price_cents FROM products WHERE id='pin' AND active=1")
      .first<{ price_cents: number }>();
    if (!product)
      throw new HttpError(409, "This product is currently unavailable.");
    amount = quantity * product.price_cents;
  } else {
    const raw = String(data.amount);
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw))
      throw new HttpError(400, "Choose a donation amount from $5 to $1,000.");
    amount = Math.round(Number(raw) * 100);
    if (!Number.isSafeInteger(amount) || amount < 500 || amount > 100000)
      throw new HttpError(400, "Choose a donation amount from $5 to $1,000.");
    if (!["One time", "Monthly", "Yearly"].includes(String(data.frequency)))
      throw new HttpError(400, "Choose a donation frequency.");
    frequency = data.frequency as Order["frequency"];
  }
  const stripe = await client(env, factory);
  let order = await database(env)
    .prepare("SELECT * FROM orders WHERE request_key=?")
    .bind(requestKey)
    .first<Order>();
  if (order) {
    if (
      order.customer_email !== contact ||
      order.kind !== kind ||
      order.quantity !== quantity ||
      order.amount_cents !== amount ||
      order.frequency !== frequency
    )
      throw new HttpError(
        409,
        "This checkout request has changed. Refresh and try again.",
      );
    if (order.status === "awaiting_payment" && order.checkout_url)
      return json({ url: order.checkout_url });
    throw new HttpError(
      409,
      "This checkout has already been started. Please refresh or check its payment status.",
    );
  }
  const id = crypto.randomUUID();
  try {
    await reserveOrder(env, {
      id,
      request_key: requestKey,
      kind,
      quantity,
      amount_cents: amount,
      frequency,
      customer_email: contact,
    });
  } catch (error) {
    const existing = await database(env)
      .prepare("SELECT * FROM orders WHERE request_key=?")
      .bind(requestKey)
      .first<Order>();
    if (
      existing?.customer_email === contact &&
      existing?.checkout_url &&
      existing.kind === kind &&
      existing.quantity === quantity &&
      existing.amount_cents === amount &&
      existing.frequency === frequency &&
      existing.status === "awaiting_payment"
    )
      return json({ url: existing.checkout_url });
    throw error;
  }
  order = await getOrder(env, id);
  if (!order) throw new HttpError(409, "The order could not be reserved.");
  let session: Stripe.Checkout.Session | null = null;
  try {
    session = await createCheckout(stripe, env, order, contact);
    if (
      !session.url ||
      new URL(session.url).origin !== "https://checkout.stripe.com"
    )
      throw new Error("Missing Stripe checkout URL.");
    await database(env)
      .prepare(
        "UPDATE orders SET stripe_session_id=?,checkout_url=?,updated_at=? WHERE id=?",
      )
      .bind(session.id, session.url, Math.floor(Date.now() / 1000), id)
      .run();
    return json({ url: session.url });
  } catch {
    // Keep stock reserved if Stripe's outcome is uncertain. The scheduled
    // reconciliation releases it only after the session has expired.
    if (session?.id) {
      try {
        await database(env)
          .prepare(
            "UPDATE orders SET stripe_session_id=?,updated_at=? WHERE id=?",
          )
          .bind(session.id, Math.floor(Date.now() / 1000), id)
          .run();
        const expired = await stripe.checkout.sessions.expire(session.id);
        if (expired.status === "expired")
          await releaseReservation(env, id, "payment_failed");
      } catch {
        console.error("An incomplete checkout needs reconciliation.");
      }
    }
    throw new HttpError(
      502,
      "We could not confirm that checkout opened. Please refresh or contact FedFam before trying again.",
    );
  }
}
async function webhook(request: Request, env: Env, factory: StripeFactory) {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET)
    throw new HttpError(503, "Payment notifications are not configured.");
  const raw = await readText(request, 1048576);
  if (raw.length > 1048576) throw new HttpError(413, "Webhook is too large.");
  const signature = request.headers.get("stripe-signature");
  if (!signature) throw new HttpError(400, "Missing Stripe signature.");
  const stripe = factory(env.STRIPE_SECRET_KEY);
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      raw,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
      300,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    throw new HttpError(400, "Invalid Stripe signature.");
  }
  const account = (event as Stripe.Event & { account?: string }).account;
  if (account && account !== env.EXPECTED_STRIPE_ACCOUNT)
    throw new HttpError(400, "Incorrect Stripe account.");
  if (event.livemode !== env.STRIPE_SECRET_KEY.includes("_live_"))
    throw new HttpError(400, "Incorrect Stripe mode.");
  await processEvent(env, event);
  return json({ received: true });
}
async function status(request: Request, env: Env, factory: StripeFactory) {
  const sessionId = new URL(request.url).searchParams.get("session_id") || "";
  if (!/^cs_(?:test_|live_)?[a-zA-Z0-9_]{10,220}$/.test(sessionId))
    throw new HttpError(400, "Invalid checkout reference.");
  await rateLimit(request, env, "status", 60, 60);
  let order = await database(env)
    .prepare("SELECT * FROM orders WHERE stripe_session_id=?")
    .bind(sessionId)
    .first<Order>();
  if (!order) throw new HttpError(404, "We could not find this checkout.");
  if (order.status === "awaiting_payment") {
    const stripe = await client(env, factory);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status === "paid") await applySession(env, session);
    else if (session.status === "expired")
      await releaseReservation(env, order.id, "expired");
    order = (await getOrder(env, order.id))!;
  }
  // Public confirmation contains no customer name, email, phone, or address.
  return json({
    id: order.id,
    kind: order.kind,
    status: order.status,
    quantity: order.quantity,
    amount: order.amount_cents,
    currency: order.currency,
    frequency: order.frequency,
    ...(order.kind === "pin" && order.status === "paid"
      ? { deliveryDetailsComplete: fulfillmentIssues(order).length === 0 }
      : {}),
  });
}
async function admin(
  request: Request,
  env: Env,
  path: string,
  factory: StripeFactory,
) {
  if (path === "/api/admin/login" && request.method === "POST")
    return login(request, env);
  if (path === "/api/admin/logout" && request.method === "POST")
    return logout(request, env);
  if (request.headers.has("origin")) sameOrigin(request, env);
  if (request.headers.get("sec-fetch-site") === "cross-site")
    throw new HttpError(403, "This request must start on the FedFam website.");
  await requireAdmin(request, env);
  if (
    path.startsWith("/api/admin/orders/") &&
    path.endsWith("/cancel") &&
    request.method === "POST"
  ) {
    sameOrigin(request, env);
    const id = path.split("/").at(-2)!,
      order = await getOrder(env, id);
    if (!order) throw new HttpError(404, "Order not found.");
    if (order.status !== "awaiting_payment" || !order.stripe_session_id)
      throw new HttpError(
        409,
        "Only an open, unpaid Stripe checkout can be cancelled.",
      );
    const stripe = await client(env, factory);
    let session = await stripe.checkout.sessions.retrieve(
      order.stripe_session_id,
    );
    if (session.payment_status === "paid") {
      await applySession(env, session);
      throw new HttpError(
        409,
        "This checkout has already been paid. Refresh the order list.",
      );
    }
    if (session.status === "open")
      session = await stripe.checkout.sessions.expire(session.id);
    if (session.status !== "expired")
      throw new HttpError(
        409,
        "Stripe has not confirmed cancellation. Refresh before trying again.",
      );
    await releaseReservation(env, order.id, "cancelled");
    return json({ cancelled: true });
  }
  if (path === "/api/admin/session" && request.method === "GET")
    return json({ authenticated: true });
  if (path === "/api/admin/orders" && request.method === "GET") {
    const url = new URL(request.url),
      search = (url.searchParams.get("q") || "").slice(0, 200);
    const offset = Math.max(
      0,
      Math.min(100000, Math.floor(Number(url.searchParams.get("offset")) || 0)),
    );
    let pattern = "";
    for (const char of search) {
      const escaped = ["%", "_", "\\"].includes(char) ? "\\" + char : char;
      if (new TextEncoder().encode(pattern + escaped).length > 46) break;
      pattern += escaped;
    }
    pattern = "%" + pattern + "%";
    const result = await database(env)
      .prepare(
        "SELECT * FROM orders WHERE id LIKE ? ESCAPE '\\' OR COALESCE(customer_email,'') LIKE ? ESCAPE '\\' OR COALESCE(customer_name,'') LIKE ? ESCAPE '\\' ORDER BY created_at DESC LIMIT 50 OFFSET ?",
      )
      .bind(pattern, pattern, pattern, offset)
      .all<Order>();
    const stock = await database(env)
      .prepare("SELECT stock FROM products WHERE id='pin'")
      .first<{ stock: number }>();
    const reserved = await database(env)
      .prepare(
        "SELECT COALESCE(SUM(quantity),0) AS count FROM orders WHERE kind='pin' AND reserved=1",
      )
      .first<{ count: number }>();
    return json({
      orders: result.results.map(
        ({ request_key: _a, checkout_url: _b, ...order }) => order,
      ),
      stock: stock?.stock || 0,
      reserved: reserved?.count || 0,
      stripeAccount: env.EXPECTED_STRIPE_ACCOUNT,
    });
  }
  if (path === "/api/admin/inventory" && request.method === "PATCH") {
    sameOrigin(request, env);
    const value = await body(request),
      stock = Number(value.stock),
      reason = text(value.reason, 300);
    if (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000 || !reason)
      throw new HttpError(
        400,
        "Enter a valid available-stock count and reason.",
      );
    const db = database(env);
    await db.batch([
      db
        .prepare(
          "INSERT INTO inventory_audit(id,stock_before,stock_after,reason,created_at) SELECT ?,stock,?,?,? FROM products WHERE id='pin'",
        )
        .bind(
          crypto.randomUUID(),
          stock,
          reason,
          Math.floor(Date.now() / 1000),
        ),
      db.prepare("UPDATE products SET stock=? WHERE id='pin'").bind(stock),
    ]);
    return json({ stock });
  }
  if (path.startsWith("/api/admin/orders/") && request.method === "PATCH") {
    sameOrigin(request, env);
    const id = path.split("/").pop()!,
      order = await getOrder(env, id);
    if (!order) throw new HttpError(404, "Order not found.");
    const value = await body(request),
      fulfillment = text(value.fulfillment_status, 30),
      tracking = text(value.tracking ?? "", 200),
      notes = text(value.notes ?? "", 1000);
    if (!["unfulfilled", "fulfilled"].includes(fulfillment))
      throw new HttpError(400, "Invalid fulfillment status.");
    if (
      fulfillment === "fulfilled" &&
      (order.kind !== "pin" || order.status !== "paid")
    )
      throw new HttpError(
        409,
        "Only a paid pin order can be marked fulfilled.",
      );
    if (fulfillment === "fulfilled" && fulfillmentIssues(order).length)
      throw new HttpError(
        409,
        "Complete the customer's name, email, phone number and delivery address before fulfillment.",
      );
    const saved = await database(env)
      .prepare(
        "UPDATE orders SET fulfillment_status=?,tracking=?,notes=?,updated_at=? WHERE id=? AND (?!='fulfilled' OR (kind='pin' AND status='paid'))",
      )
      .bind(
        fulfillment,
        tracking,
        notes,
        Math.floor(Date.now() / 1000),
        id,
        fulfillment,
      )
      .run();
    if (!saved.meta.changes)
      throw new HttpError(
        409,
        "The order changed. Refresh before updating fulfillment.",
      );
    return json({ updated: true });
  }
  throw new HttpError(404, "Not found.");
}
export function createServer(factory: StripeFactory = stripeFactory) {
  const server = {
    async fetch(request: Request, env: Env): Promise<Response> {
      const url = new URL(request.url),
        path = url.pathname.replace(/\/$/, "") || "/";
      try {
        if (path === "/api/newsletter-form" && request.method === "GET") {
          let form: URL;
          try {
            form = new URL(env.WIX_NEWSLETTER_FORM_URL || "");
          } catch {
            throw new HttpError(503, "Newsletter signup is being connected.");
          }
          if (
            form.protocol !== "https:" ||
            !!form.username ||
            !!form.password ||
            !!form.port ||
            !form.hostname.endsWith(".wixforms.com") ||
            !form.pathname.startsWith("/f/")
          )
            throw new HttpError(503, "Newsletter signup is being connected.");
          return new Response(null, {
            status: 302,
            headers: {
              Location: form.href,
              "Cache-Control": "no-store",
              "X-Robots-Tag": "noindex",
            },
          });
        }
        if (path === "/api/catalog" && request.method === "GET") {
          const product = env.DB
            ? await env.DB.prepare(
                "SELECT id,name,price_cents,currency,stock,shipping_cents FROM products WHERE id='pin' AND active=1",
              ).first()
            : null;
          return json({
            product,
            checkoutReady: checkoutConfigured(env),
            newsletterReady: Boolean(env.WIX_NEWSLETTER_FORM_URL),
          });
        }
        if (path === "/api/checkout/pin" && request.method === "POST")
          return await beginCheckout(request, env, "pin", factory);
        if (path === "/api/donations" && request.method === "POST")
          return await beginCheckout(request, env, "donation", factory);
        if (path === "/api/stripe/webhook" && request.method === "POST")
          return await webhook(request, env, factory);
        if (path === "/api/orders/status" && request.method === "GET")
          return await status(request, env, factory);
        if (path.startsWith("/api/admin/"))
          return await admin(request, env, path, factory);
        if (path === "/api" || path.startsWith("/api/"))
          throw new HttpError(404, "Not found.");
        if (!env.ASSETS) throw new HttpError(404, "Not found.");
        const response = await env.ASSETS.fetch(request);
        return response;
      } catch (error) {
        if (error instanceof HttpError)
          return json(
            { message: error.message },
            error.status,
            error.status === 429 ? { "Retry-After": "900" } : {},
          );
        console.error(
          "FedFam request failed:",
          error instanceof Error ? error.name : "Unknown error",
        );
        return json(
          {
            message:
              "This service is temporarily unavailable. Please try again later.",
          },
          503,
        );
      }
    },
    async scheduled(_controller: unknown, env: Env) {
      await reconcile(env, factory);
    },
  };
  return {
    ...server,
    async fetch(request: Request, env: Env) {
      const response = await server.fetch(request, env);
      const path = new URL(request.url).pathname;
      if (path !== "/api" && !path.startsWith("/api/")) return response;
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-store, private");
      headers.set("Referrer-Policy", "no-referrer");
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("X-Frame-Options", "DENY");
      headers.set(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=()",
      );
      headers.set(
        "Content-Security-Policy",
        "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      );
      if (new URL(request.url).protocol === "https:")
        headers.set("Strict-Transport-Security", "max-age=31536000");
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    },
  };
}
export default createServer();
