import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  it,
  expect,
  vi,
} from "vitest";
import fs from "node:fs";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import Stripe from "stripe";
import { createServer } from "../worker/index";
import { passwordHash } from "../worker/security";
import { reconcile } from "../worker/billing";
import type { Env, Order } from "../worker/types";

const origin = "https://fedfam.test";
let mf: Miniflare, env: Env, server: ReturnType<typeof createServer>;
const sessions = new Map<string, Stripe.Checkout.Session>();
let create: ReturnType<typeof vi.fn>,
  retrieve: ReturnType<typeof vi.fn>,
  expire: ReturnType<typeof vi.fn>;
let fake: Stripe;
const sdk = new Stripe("sk_test_fixture", {
  httpClient: Stripe.createFetchHttpClient(),
});
function request(
  path: string,
  method = "GET",
  data?: unknown,
  headers: Record<string, string> = {},
) {
  return server.fetch(
    new Request(origin + path, {
      method,
      headers: {
        origin,
        "content-type": "application/json",
        "cf-connecting-ip": "192.0.2.1",
        ...headers,
      },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    }),
    env,
  );
}
async function checkout(kind = "pin", data: Record<string, unknown> = {}) {
  return request(
    kind === "pin" ? "/api/checkout/pin" : "/api/donations",
    "POST",
    {
      email: "buyer@example.com",
      idempotencyKey: crypto.randomUUID(),
      ...(kind === "pin"
        ? { quantity: 1 }
        : { amount: "25.50", frequency: "One time" }),
      ...data,
    },
  );
}
async function stock() {
  return (await env
    .DB!.prepare("SELECT stock FROM products WHERE id='pin'")
    .first<{ stock: number }>())!.stock;
}
async function order() {
  return (await env
    .DB!.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 1")
    .first<Order>())!;
}
function paid(session: Stripe.Checkout.Session) {
  return {
    ...session,
    payment_status: "paid",
    status: "complete",
    customer_email: "buyer@example.com",
    customer_details: {
      email: "buyer@example.com",
      name: "Sample Buyer",
      phone: "+12025550123",
    },
    payment_intent: "pi_unit_fixture",
    collected_information: {
      shipping_details: {
        name: "Sample Buyer",
        address: {
          line1: "1 Test Street",
          line2: null,
          city: "Testville",
          state: "VA",
          postal_code: "00000",
          country: "US",
        },
      },
    },
  } as unknown as Stripe.Checkout.Session;
}
async function webhook(
  session: Stripe.Checkout.Session,
  eventId = "evt_unit_fixture",
  extra: Record<string, unknown> = {},
) {
  const payload = JSON.stringify({
    id: eventId,
    type: "checkout.session.completed",
    livemode: false,
    data: { object: session },
    ...extra,
  });
  const header = await sdk.webhooks.generateTestHeaderStringAsync({
    payload,
    secret: env.STRIPE_WEBHOOK_SECRET!,
  });
  return server.fetch(
    new Request(origin + "/api/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": header },
      body: payload,
    }),
    env,
  );
}
beforeAll(async () => {
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default {fetch(){return new Response('test')}}",
      compatibilityDate: "2026-12-26",
      d1Databases: ["DB"],
    }),
  );
  const db = await mf.getD1Database("DB");
  env = {
    DB: db as unknown as Env["DB"],
    SITE_ORIGIN: origin,
    EXPECTED_STRIPE_ACCOUNT: "acct_unit_fedfam",
    STRIPE_SECRET_KEY: "sk_test_fixture",
    STRIPE_WEBHOOK_SECRET: "unit-webhook-signing-value",
    ADMIN_PASSWORD_HASH: await passwordHash("fixture-admin-password"),
    WIX_NEWSLETTER_FORM_URL: "https://fedfam.wixforms.com/f/12345",
  };
  const statements = fs
    .readdirSync("migrations")
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => fs.readFileSync("migrations/" + name, "utf8"))
    .join(";")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  await db.batch(statements.map((sql) => db.prepare(sql)));
});
afterAll(async () => {
  await mf?.dispose();
});
beforeEach(async () => {
  await env.DB!.batch(
    [
      "DELETE FROM orders",
      "DELETE FROM rate_limits",
      "DELETE FROM admin_sessions",
      "DELETE FROM stripe_events",
      "DELETE FROM inventory_audit",
      "UPDATE products SET stock=100 WHERE id='pin'",
    ].map((sql) => env.DB!.prepare(sql)),
  );
  sessions.clear();
  create = vi.fn(async (params: Stripe.Checkout.SessionCreateParams) => {
    const item = params.line_items![0],
      id = "cs_test_" + crypto.randomUUID().replaceAll("-", "");
    const session = {
      id,
      url: "https://checkout.stripe.com/c/pay/" + id,
      metadata: params.metadata,
      currency: "usd",
      amount_total: item.price_data!.unit_amount! * item.quantity!,
      payment_status: "unpaid",
      status: "open",
      expires_at: params.expires_at,
    } as unknown as Stripe.Checkout.Session;
    sessions.set(id, session);
    return session;
  });
  retrieve = vi.fn(async (id: string) => {
    const value = sessions.get(id);
    if (!value) throw Error("Not found");
    return value;
  });
  expire = vi.fn(async (id: string) => {
    const value = {
      ...sessions.get(id),
      status: "expired",
    } as Stripe.Checkout.Session;
    sessions.set(id, value);
    return value;
  });
  fake = {
    accounts: {
      retrieveCurrent: vi.fn(async () => ({
        id: env.EXPECTED_STRIPE_ACCOUNT,
        charges_enabled: true,
      })),
    },
    checkout: {
      sessions: {
        create,
        retrieve,
        expire,
        list: () => ({
          autoPagingEach: async (
            callback: (
              value: Stripe.Checkout.Session,
            ) => Promise<boolean | undefined>,
          ) => {
            for (const value of sessions.values())
              if ((await callback(value)) === false) break;
          },
        }),
      },
    },
    webhooks: sdk.webhooks,
  } as unknown as Stripe;
  server = createServer(() => fake);
});
describe("native checkout and inventory", () => {
  it("uses the server price, free shipping, shipping collection, and Stripe metadata", async () => {
    const response = await checkout("pin", {
      quantity: 2,
      amount: 1,
      price: 1,
    });
    expect(response.status).toBe(200);
    await expect(stock()).resolves.toBe(98);
    const params = create.mock
      .calls[0][0] as Stripe.Checkout.SessionCreateParams;
    expect(params.line_items![0].price_data!.unit_amount).toBe(1200);
    expect(
      params.shipping_options![0].shipping_rate_data!.fixed_amount!.amount,
    ).toBe(0);
    expect(params.shipping_address_collection!.allowed_countries).toContain(
      "US",
    );
    expect(params.shipping_address_collection!.allowed_countries).toContain(
      "CA",
    );
    expect(params.phone_number_collection!.enabled).toBe(true);
    expect(params.name_collection?.individual).toEqual({
      enabled: true,
      optional: false,
    });
    expect(params.branding_settings).toMatchObject({
      display_name: "FedFam",
      background_color: "#f7f5f0",
      button_color: "#142b45",
    });
    expect(params.branding_settings?.logo).toEqual({
      type: "url",
      url: origin + "/assets/brand/fedfam-official.png",
    });
    expect(params.allowed_payment_method_types).toEqual(["card"]);
    expect((await order()).status).toBe("awaiting_payment");
  });
  it("does not oversell during competing orders", async () => {
    const result = await Promise.all([
      checkout("pin", { quantity: 70 }),
      checkout("pin", { quantity: 70 }),
    ]);
    expect(result.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await stock()).toBe(30);
    expect(create).toHaveBeenCalledTimes(1);
  });
  it("reuses the same request and rejects changed contents", async () => {
    const idempotencyKey = crypto.randomUUID();
    expect((await checkout("pin", { idempotencyKey })).status).toBe(200);
    expect((await checkout("pin", { idempotencyKey })).status).toBe(200);
    expect(create).toHaveBeenCalledTimes(1);
    expect(await stock()).toBe(99);
    expect(
      (await checkout("pin", { idempotencyKey, quantity: 2 })).status,
    ).toBe(409);
  });
  it("rejects invalid inputs and cross-origin writes", async () => {
    for (const quantity of [0, -1, 0.5, 101])
      expect(
        (await checkout("pin", { quantity })).status,
      ).toBeGreaterThanOrEqual(400);
    expect((await checkout("pin", { email: "invalid" })).status).toBe(400);
    expect(
      (
        await request(
          "/api/checkout/pin",
          "POST",
          {},
          { origin: "https://other.test" },
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await request("/api/checkout/pin", "POST", {
          padding: "x".repeat(17000),
        })
      ).status,
    ).toBe(413);
    expect(await stock()).toBe(100);
    expect(create).not.toHaveBeenCalled();
  });
  it("builds recurring donations within the existing amount limits", async () => {
    expect((await checkout("donation", { amount: "4.99" })).status).toBe(400);
    expect((await checkout("donation", { amount: "1000.01" })).status).toBe(
      400,
    );
    expect((await checkout("donation", { frequency: "Monthly" })).status).toBe(
      200,
    );
    const params = create.mock
      .calls[0][0] as Stripe.Checkout.SessionCreateParams;
    expect(params.mode).toBe("subscription");
    expect(params.branding_settings?.display_name).toBe("FedFam");
    expect(params.line_items![0].price_data!.recurring!.interval).toBe("month");
    expect(params.line_items![0].price_data!.unit_amount).toBe(2550);
    expect(await stock()).toBe(100);
  });
  it("keeps inventory reserved when Stripe creation times out", async () => {
    create.mockRejectedValueOnce(Error("Network timeout"));
    expect((await checkout()).status).toBe(502);
    expect(await stock()).toBe(99);
    await env.DB!.prepare("UPDATE orders SET expires_at=0").run();
    await reconcile(env, () => fake);
    expect(await stock()).toBe(100);
  });
  it("finds an ambiguous paid session before returning reserved inventory", async () => {
    create.mockImplementationOnce(
      async (params: Stripe.Checkout.SessionCreateParams) => {
        const id = "cs_test_ambiguous_checkout_reference";
        sessions.set(
          id,
          paid({
            id,
            metadata: params.metadata,
            currency: "usd",
            amount_total: 1200,
          } as unknown as Stripe.Checkout.Session),
        );
        throw Error("Reply lost after Stripe created the session");
      },
    );
    expect((await checkout()).status).toBe(502);
    await env.DB!.prepare("UPDATE orders SET expires_at=0").run();
    await reconcile(env, () => fake);
    expect((await order()).status).toBe("paid");
    expect(await stock()).toBe(99);
  });
  it("fails closed when Stripe credentials or account identity are wrong", async () => {
    const without = { ...env, STRIPE_SECRET_KEY: undefined };
    expect(
      (await server.fetch(new Request(origin + "/api/catalog"), without))
        .status,
    ).toBe(200);
    expect(
      (
        (await (
          await server.fetch(new Request(origin + "/api/catalog"), without)
        ).json()) as { checkoutReady: boolean }
      ).checkoutReady,
    ).toBe(false);
    (
      fake.accounts.retrieveCurrent as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValueOnce({ id: "acct_other", charges_enabled: true });
    expect((await checkout()).status).toBe(503);
    expect(await stock()).toBe(100);
  });
});
describe("Stripe payment verification", () => {
  it("stores all required delivery details and exposes no contact data publicly", async () => {
    await checkout();
    const session = paid([...sessions.values()][0]);
    await webhook(session);
    const current = await order();
    expect(current).toMatchObject({
      customer_name: "Sample Buyer",
      customer_email: "buyer@example.com",
      customer_phone: "+12025550123",
      status: "paid",
    });
    expect(JSON.parse(current.shipping_json!)).toMatchObject({
      line1: "1 Test Street",
      city: "Testville",
      state: "VA",
      postal_code: "00000",
      country: "US",
    });
    const response = await request(
        "/api/orders/status?session_id=" + session.id,
      ),
      result = (await response.json()) as Record<string, unknown>;
    expect(result.deliveryDetailsComplete).toBe(true);
    for (const key of [
      "customer_name",
      "customer_email",
      "customer_phone",
      "shipping_json",
    ])
      expect(result).not.toHaveProperty(key);
    const login = await request("/api/admin/login", "POST", {
        password: "fixture-admin-password",
      }),
      cookie = login.headers.get("set-cookie")!.split(";")[0];
    expect(
      (
        await request(
          "/api/admin/orders/" + current.id,
          "PATCH",
          {
            fulfillment_status: "fulfilled",
            tracking: "TEST-TRACKING",
            notes: "Packed test fixture",
          },
          { cookie },
        )
      ).status,
    ).toBe(200);
  });
  it("records verified payment truthfully but blocks shipping an incomplete order", async () => {
    await checkout();
    const session = paid([...sessions.values()][0]);
    const incomplete = {
      ...session,
      customer_details: { ...session.customer_details, phone: null },
    } as Stripe.Checkout.Session;
    expect((await webhook(incomplete)).status).toBe(200);
    const current = await order();
    expect(current.status).toBe("paid");
    const publicStatus = await request(
      "/api/orders/status?session_id=" + session.id,
    );
    expect(await publicStatus.json()).toMatchObject({
      status: "paid",
      deliveryDetailsComplete: false,
    });
    const login = await request("/api/admin/login", "POST", {
        password: "fixture-admin-password",
      }),
      cookie = login.headers.get("set-cookie")!.split(";")[0];
    expect(
      (
        await request(
          "/api/admin/orders/" + current.id,
          "PATCH",
          { fulfillment_status: "fulfilled", tracking: "", notes: "" },
          { cookie },
        )
      ).status,
    ).toBe(409);
    expect((await order()).fulfillment_status).toBe("unfulfilled");
  });
  it("supports Stripe's individual-name field when the legacy name is absent", async () => {
    await checkout();
    const session = paid(
      [...sessions.values()][0],
    ) as Stripe.Checkout.Session & {
      collected_information: { shipping_details: { name?: string } };
    };
    session.collected_information.shipping_details.name = "";
    session.customer_details = {
      ...session.customer_details,
      individual_name: "Individual Test Buyer",
      name: null,
    } as Stripe.Checkout.Session.CustomerDetails;
    expect((await webhook(session)).status).toBe(200);
    expect((await order()).customer_name).toBe("Individual Test Buyer");
  });
  it("rejects unsigned notifications and verifies signed payments exactly once", async () => {
    await checkout();
    const current = paid([...sessions.values()][0]);
    expect((await request("/api/stripe/webhook", "POST", {})).status).toBe(400);
    expect((await webhook(current)).status).toBe(200);
    expect((await webhook(current)).status).toBe(200);
    expect((await order()).status).toBe("paid");
    expect((await order()).customer_email).toBe("buyer@example.com");
    expect(await stock()).toBe(99);
  });
  it("rejects wrong amounts and wrong accounts", async () => {
    await checkout();
    const current = paid([...sessions.values()][0]);
    expect((await webhook({ ...current, amount_total: 1 })).status).toBe(409);
    expect(
      (await webhook(current, "evt_wrong_account", { account: "acct_other" }))
        .status,
    ).toBe(400);
    expect((await order()).status).toBe("awaiting_payment");
  });
  it("releases an expired reservation only once", async () => {
    await checkout();
    const current = [...sessions.values()][0];
    expect(
      (
        await webhook(current, "evt_expired", {
          type: "checkout.session.expired",
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await webhook(current, "evt_expired_again", {
          type: "checkout.session.expired",
        })
      ).status,
    ).toBe(200);
    expect(await stock()).toBe(100);
  });
  it("confirms with Stripe and never returns personal customer data publicly", async () => {
    await checkout();
    const current = paid([...sessions.values()][0]);
    sessions.set(current.id, current);
    const response = await request(
      "/api/orders/status?session_id=" + current.id,
    );
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).toContain('"status":"paid"');
    for (const value of [
      "Sample Buyer",
      "buyer@example.com",
      "Test Street",
      "customer_email",
      "shipping_json",
    ])
      expect(text).not.toContain(value);
  });
});
describe("private administration and branded newsletter", () => {
  it("protects customer records, rate limits login, and rejects bad passwords", async () => {
    expect((await request("/api/admin/orders")).status).toBe(401);
    for (let i = 0; i < 5; i++)
      expect(
        (await request("/api/admin/login", "POST", { password: "wrong" }))
          .status,
      ).toBe(401);
    expect(
      (await request("/api/admin/login", "POST", { password: "wrong" })).status,
    ).toBe(429);
  });
  it("sets a secure session, changes stock, and logs out", async () => {
    const response = await request("/api/admin/login", "POST", {
      password: "fixture-admin-password",
    });
    expect(response.status).toBe(200);
    const setCookie = response.headers.get("set-cookie")!;
    for (const value of ["HttpOnly", "Secure", "SameSite=Strict", "__Host-"])
      expect(setCookie).toContain(value);
    const cookie = setCookie.split(";")[0],
      headers = { cookie };
    expect(
      (await request("/api/admin/orders", "GET", undefined, headers)).status,
    ).toBe(200);
    expect(
      (
        await request(
          "/api/admin/inventory",
          "PATCH",
          { stock: 75, reason: "Verified recount" },
          headers,
        )
      ).status,
    ).toBe(200);
    expect(await stock()).toBe(75);
    expect(
      (await request("/api/admin/logout", "POST", {}, headers)).status,
    ).toBe(200);
    expect(
      (await request("/api/admin/orders", "GET", undefined, headers)).status,
    ).toBe(401);
  });
  it("cancels an unpaid Stripe checkout before returning inventory", async () => {
    await checkout();
    const current = await order();
    const login = await request("/api/admin/login", "POST", {
        password: "fixture-admin-password",
      }),
      cookie = login.headers.get("set-cookie")!.split(";")[0];
    expect(
      (
        await request(
          "/api/admin/orders/" + current.id + "/cancel",
          "POST",
          {},
          { cookie },
        )
      ).status,
    ).toBe(200);
    expect(expire).toHaveBeenCalledWith(current.stripe_session_id);
    expect(await stock()).toBe(100);
    expect((await order()).status).toBe("cancelled");
    expect(
      (
        await request(
          "/api/admin/orders/" + current.id + "/cancel",
          "POST",
          {},
          { cookie },
        )
      ).status,
    ).toBe(409);
    expect(await stock()).toBe(100);
  });
  it("does not cancel a checkout that Stripe has already marked paid", async () => {
    await checkout();
    const current = await order(),
      session = paid([...sessions.values()][0]);
    sessions.set(session.id, session);
    const login = await request("/api/admin/login", "POST", {
        password: "fixture-admin-password",
      }),
      cookie = login.headers.get("set-cookie")!.split(";")[0];
    expect(
      (
        await request(
          "/api/admin/orders/" + current.id + "/cancel",
          "POST",
          {},
          { cookie },
        )
      ).status,
    ).toBe(409);
    expect(expire).not.toHaveBeenCalled();
    expect(await stock()).toBe(99);
    expect((await order()).status).toBe("paid");
  });
  it("will not mark an unpaid pin fulfilled", async () => {
    await checkout();
    const current = await order(),
      response = await request("/api/admin/login", "POST", {
        password: "fixture-admin-password",
      });
    const cookie = response.headers.get("set-cookie")!.split(";")[0];
    expect(
      (
        await request(
          "/api/admin/orders/" + current.id,
          "PATCH",
          { fulfillment_status: "fulfilled", tracking: "", notes: "" },
          { cookie },
        )
      ).status,
    ).toBe(409);
  });
  it("serves the existing signup only inside the approved Wix form destination", async () => {
    const response = await request("/api/newsletter-form");
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(env.WIX_NEWSLETTER_FORM_URL);
    const invalid = await server.fetch(
      new Request(origin + "/api/newsletter-form"),
      { ...env, WIX_NEWSLETTER_FORM_URL: "https://other.test/f/123" },
    );
    expect(invalid.status).toBe(503);
  });
  it("bounds Unicode order searches and fractional offsets without server errors", async () => {
    const login = await request("/api/admin/login", "POST", {
        password: "fixture-admin-password",
      }),
      cookie = login.headers.get("set-cookie")!.split(";")[0];
    expect(
      (
        await request(
          "/api/admin/orders?q=" +
            encodeURIComponent("Aé".repeat(60)) +
            "&offset=1.5",
          "GET",
          undefined,
          { cookie },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await request(
          "/api/admin/orders?q=" + encodeURIComponent("%_'\\\\"),
          "GET",
          undefined,
          { cookie },
        )
      ).status,
    ).toBe(200);
  });
  it("does not let unknown APIs fall through to the public SPA", async () => {
    expect((await request("/api")).status).toBe(404);
    const response = await request("/api/not-a-route");
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");
  });
});

describe("security boundaries", () => {
  it("protects successful, rejected, and redirect API responses consistently", async () => {
    for (const path of [
      "/api/catalog",
      "/api/admin/session",
      "/api/not-a-route",
      "/api/newsletter-form",
    ]) {
      const response = await request(path);
      expect(response.headers.get("cache-control")).toBe("no-store, private");
      expect(response.headers.get("referrer-policy")).toBe("no-referrer");
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("x-frame-options")).toBe("DENY");
      expect(response.headers.get("strict-transport-security")).toBe(
        "max-age=31536000",
      );
      expect(response.headers.get("content-security-policy")).toContain(
        "default-src 'none'",
      );
      expect(response.headers.has("access-control-allow-origin")).toBe(false);
    }
  });
  it("binds checkout retries to the original email without creating another Stripe session", async () => {
    const idempotencyKey = crypto.randomUUID();
    expect((await checkout("pin", { idempotencyKey })).status).toBe(200);
    expect(
      (await checkout("pin", { idempotencyKey, email: "another@example.com" }))
        .status,
    ).toBe(409);
    expect((await checkout("pin", { idempotencyKey })).status).toBe(200);
    expect(create).toHaveBeenCalledTimes(1);
    expect(await stock()).toBe(99);
  });
  it("blocks excessive checkout requests before contacting Stripe", async () => {
    for (let i = 0; i < 12; i++) expect((await checkout()).status).toBe(200);
    expect((await checkout()).status).toBe(429);
    expect(fake.accounts.retrieveCurrent).toHaveBeenCalledTimes(12);
    expect(create).toHaveBeenCalledTimes(12);
  });
  it("requires a real JSON media type for mutations", async () => {
    const response = await request(
      "/api/checkout/pin",
      "POST",
      {
        email: "buyer@example.com",
        quantity: 1,
        idempotencyKey: crypto.randomUUID(),
      },
      { "content-type": "text/plain;application/json" },
    );
    expect(response.status).toBe(415);
    expect(fake.accounts.retrieveCurrent).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect(await stock()).toBe(100);
  });
  it("rejects cross-site reads of private order data even with an admin cookie", async () => {
    const login = await request("/api/admin/login", "POST", {
      password: "fixture-admin-password",
    });
    const cookie = login.headers.get("set-cookie")!.split(";")[0];
    expect(
      (
        await request("/api/admin/orders", "GET", undefined, {
          cookie,
          origin: "https://other.test",
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request("/api/admin/orders", "GET", undefined, {
          cookie,
          "sec-fetch-site": "cross-site",
        })
      ).status,
    ).toBe(403);
    expect(
      (await request("/api/admin/orders", "GET", undefined, { cookie })).status,
    ).toBe(200);
  });
  it("rejects credential-bearing and nonstandard-port newsletter redirects", async () => {
    for (const url of [
      "https://user:pass@fedfam.wixforms.com/f/123",
      "https://fedfam.wixforms.com:8443/f/123",
    ]) {
      const response = await server.fetch(
        new Request(origin + "/api/newsletter-form"),
        { ...env, WIX_NEWSLETTER_FORM_URL: url },
      );
      expect(response.status).toBe(503);
      expect(response.headers.has("location")).toBe(false);
    }
  });
});
