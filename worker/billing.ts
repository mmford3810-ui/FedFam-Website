import Stripe from "stripe";
import { database, HttpError, type Env, type Order } from "./types";
import { getOrder, releaseReservation } from "./repository";
import { shippingCountries } from "./shipping-countries";
export type StripeFactory = (key: string) => Stripe;
export const stripeFactory: StripeFactory = (key) =>
  new Stripe(key, {
    httpClient: Stripe.createFetchHttpClient(),
    maxNetworkRetries: 2,
    timeout: 15000,
  });
export function checkoutConfigured(env: Env) {
  return Boolean(env.DB && env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
}
export async function client(env: Env, factory = stripeFactory) {
  if (!checkoutConfigured(env))
    throw new HttpError(
      503,
      "Stripe checkout is being connected. Please try again later.",
    );
  const stripe = factory(env.STRIPE_SECRET_KEY!);
  const account = await stripe.accounts.retrieveCurrent();
  if (account.id !== env.EXPECTED_STRIPE_ACCOUNT || !account.charges_enabled)
    throw new HttpError(
      503,
      "The FedFam Stripe account is not ready to accept this payment.",
    );
  return stripe;
}
function objectId(value: string | { id: string } | null | undefined) {
  return typeof value === "string" ? value : value?.id || null;
}
export async function createCheckout(
  stripe: Stripe,
  env: Env,
  order: Order,
  email: string,
) {
  const metadata = { fedfam_order_id: order.id, fedfam_kind: order.kind };
  const recurring =
    order.frequency === "Monthly"
      ? { interval: "month" as const }
      : order.frequency === "Yearly"
        ? { interval: "year" as const }
        : undefined;
  const base: Stripe.Checkout.SessionCreateParams = {
    mode: recurring ? "subscription" : "payment",
    client_reference_id: order.id,
    customer_email: email,
    branding_settings: {
      display_name: "FedFam",
      background_color: "#f7f5f0",
      button_color: "#142b45",
      font_family: "inter",
      border_style: "rounded",
      logo: {
        type: "url",
        url: env.SITE_ORIGIN + "/assets/brand/fedfam-official.png",
      },
    },
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount:
            order.kind === "pin"
              ? order.amount_cents / order.quantity
              : order.amount_cents,
          product_data: {
            name:
              order.kind === "pin"
                ? "FedFam Custom Lapel Pin"
                : "Support FedFam",
            ...(order.kind === "pin"
              ? {
                  images: [
                    env.SITE_ORIGIN + "/assets/images/fedfam-lapel-pin.jpg",
                  ],
                }
              : {}),
          },
          ...(recurring ? { recurring } : {}),
        },
        quantity: order.quantity,
      },
    ],
    metadata,
    success_url:
      env.SITE_ORIGIN + "/checkout/return?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: env.SITE_ORIGIN + "/checkout/return?cancelled=1",
    expires_at: order.expires_at,
    allowed_payment_method_types: ["card"],
    ...(recurring
      ? { subscription_data: { metadata } }
      : { payment_intent_data: { metadata, receipt_email: email } }),
  };
  if (order.kind === "pin") {
    base.shipping_address_collection = {
      allowed_countries: [...shippingCountries],
    };
    base.phone_number_collection = { enabled: true };
    base.name_collection = { individual: { enabled: true, optional: false } };
    base.shipping_options = [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          fixed_amount: { amount: 0, currency: "usd" },
          display_name: "Free shipping",
        },
      },
    ];
    base.customer_creation = "always";
  }
  return stripe.checkout.sessions.create(base, {
    idempotencyKey: "fedfam-" + order.id,
  });
}
type CompatibleSession = Stripe.Checkout.Session & {
  shipping_details?: { name?: string; address?: unknown } | null;
  collected_information?: {
    shipping_details?: { name?: string; address?: unknown } | null;
  } | null;
};
export async function applySession(env: Env, session: Stripe.Checkout.Session) {
  const id = session.metadata?.fedfam_order_id;
  if (!id) return;
  const order = await getOrder(env, id);
  if (
    !order ||
    (order.stripe_session_id && order.stripe_session_id !== session.id)
  )
    return;
  if (session.payment_status !== "paid") return;
  if (
    session.currency !== order.currency ||
    session.amount_total !== order.amount_cents
  )
    throw new HttpError(409, "Payment amount does not match the order.");
  const info =
    (session as CompatibleSession).collected_information?.shipping_details ||
    (session as CompatibleSession).shipping_details;
  const details = session.customer_details;
  // A verified payment stays paid even if contact details need staff follow-up.
  // Fulfillment is separately blocked until all required contact fields are present.
  await database(env)
    .prepare(
      "UPDATE orders SET status='paid',reserved=0,stripe_session_id=?,payment_intent_id=?,subscription_id=?,customer_name=?,customer_email=?,customer_phone=?,shipping_json=?,paid_at=COALESCE(paid_at,?),updated_at=? WHERE id=? AND status IN ('awaiting_payment','paid')",
    )
    .bind(
      session.id,
      objectId(session.payment_intent),
      objectId(session.subscription),
      info?.name || details?.individual_name || details?.name || null,
      details?.email || session.customer_email || null,
      details?.phone || null,
      info?.address ? JSON.stringify(info.address) : null,
      Math.floor(Date.now() / 1000),
      Math.floor(Date.now() / 1000),
      id,
    )
    .run();
}
export async function processEvent(env: Env, event: Stripe.Event) {
  const db = database(env);
  if (
    await db
      .prepare("SELECT id FROM stripe_events WHERE id=?")
      .bind(event.id)
      .first()
  )
    return;
  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    await applySession(env, event.data.object as Stripe.Checkout.Session);
  } else if (
    event.type === "checkout.session.expired" ||
    event.type === "checkout.session.async_payment_failed"
  ) {
    const session = event.data.object as Stripe.Checkout.Session;
    const order = session.metadata?.fedfam_order_id
      ? await getOrder(env, session.metadata.fedfam_order_id)
      : null;
    if (order && order.stripe_session_id === session.id)
      await releaseReservation(
        env,
        order.id,
        event.type.endsWith("expired") ? "expired" : "payment_failed",
      );
  } else if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    const intent = objectId(charge.payment_intent);
    if (intent)
      await db
        .prepare(
          "UPDATE orders SET status=?,updated_at=? WHERE payment_intent_id=?",
        )
        .bind(
          charge.refunded ? "refunded" : "partially_refunded",
          Math.floor(Date.now() / 1000),
          intent,
        )
        .run();
  } else if (event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as Stripe.Subscription;
    await db
      .prepare(
        "UPDATE orders SET status='subscription_cancelled',updated_at=? WHERE subscription_id=? AND kind='donation'",
      )
      .bind(Math.floor(Date.now() / 1000), subscription.id)
      .run();
  } else if (
    event.type === "invoice.paid" ||
    event.type === "invoice.payment_failed"
  ) {
    const invoice = event.data.object as Stripe.Invoice & {
      subscription?: string | null;
    };
    const sub = objectId(
      invoice.parent?.subscription_details?.subscription ||
        invoice.subscription,
    );
    if (sub)
      await db
        .prepare(
          "UPDATE orders SET status=?,updated_at=? WHERE subscription_id=? AND kind='donation' AND status!='subscription_cancelled'",
        )
        .bind(
          event.type === "invoice.paid" ? "paid" : "payment_failed",
          Math.floor(Date.now() / 1000),
          sub,
        )
        .run();
  }
  await db
    .prepare("INSERT OR IGNORE INTO stripe_events(id,processed_at) VALUES(?,?)")
    .bind(event.id, Math.floor(Date.now() / 1000))
    .run();
}
export async function reconcile(env: Env, factory = stripeFactory) {
  const db = database(env),
    now = Math.floor(Date.now() / 1000);
  await db.batch([
    db.prepare("DELETE FROM admin_sessions WHERE expires_at<?").bind(now),
    db.prepare("DELETE FROM rate_limits WHERE expires_at<?").bind(now),
  ]);
  if (!checkoutConfigured(env)) return;
  const stale = await db
    .prepare(
      "SELECT * FROM orders WHERE status='awaiting_payment' AND expires_at<? ORDER BY created_at LIMIT 25",
    )
    .bind(now)
    .all<Order>();
  if (!stale.results.length) return;
  const stripe = await client(env, factory);
  for (const order of stale.results) {
    try {
      let session: Stripe.Checkout.Session | null = null;
      if (order.stripe_session_id) {
        session = await stripe.checkout.sessions.retrieve(
          order.stripe_session_id,
        );
      } else {
        // A timed-out create can still have reached Stripe. Search the bounded
        // creation window before deciding there was no payable session.
        await stripe.checkout.sessions
          .list({
            created: { gte: order.created_at - 60, lte: order.expires_at + 60 },
            limit: 100,
          })
          .autoPagingEach(async (candidate) => {
            if (candidate.metadata?.fedfam_order_id === order.id) {
              session = candidate;
              return false;
            }
          });
        if (!session) {
          await releaseReservation(env, order.id, "expired");
          continue;
        }
        await db
          .prepare(
            "UPDATE orders SET stripe_session_id=?,updated_at=? WHERE id=?",
          )
          .bind((session as Stripe.Checkout.Session).id, now, order.id)
          .run();
      }
      if (session.payment_status === "paid") await applySession(env, session);
      else if (session.status === "expired")
        await releaseReservation(env, order.id, "expired");
      else if (session.status === "open") {
        const expired = await stripe.checkout.sessions.expire(session.id);
        if (expired.status === "expired")
          await releaseReservation(env, order.id, "expired");
      }
    } catch {
      console.error("An expired checkout needs reconciliation.");
    }
  }
}
