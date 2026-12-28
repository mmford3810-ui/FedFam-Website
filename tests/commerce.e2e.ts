import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const product = {
  id: "pin",
  name: "FedFam Custom Lapel Pin",
  price_cents: 1200,
  currency: "usd",
  stock: 100,
  shipping_cents: 0,
};
test.beforeEach(async ({ page }) => {
  await page.route("**/api/catalog", (route) =>
    route.fulfill({
      json: { product, checkoutReady: true, newsletterReady: false },
    }),
  );
  await page.route("https://checkout.stripe.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><html lang='en'><head><title>Stripe checkout fixture</title></head><body><main>Checkout test fixture</main></body></html>",
    }),
  );
});
test("pin order collects receipt email and quantity, then uses Stripe without client prices", async ({
  page,
}) => {
  let sent: Record<string, unknown> = {};
  await page.route("**/api/checkout/pin", (route) => {
    sent = route.request().postDataJSON();
    return route.fulfill({
      json: { url: "https://checkout.stripe.com/c/pay/unit-pin-checkout" },
    });
  });
  await page.goto("/shop");
  await page.getByLabel("Quantity", { exact: true }).fill("2");
  await page.getByLabel("Email for your receipt").fill("buyer@example.com");
  await page
    .getByRole("button", { name: "Order securely with Stripe" })
    .click();
  await expect(page).toHaveURL(
    "https://checkout.stripe.com/c/pay/unit-pin-checkout",
  );
  expect(sent.quantity).toBe(2);
  expect(sent.email).toBe("buyer@example.com");
  expect(sent.idempotencyKey).toBeTruthy();
  expect(sent.amount).toBeUndefined();
  expect(sent.price).toBeUndefined();
});
test("donation checkout retains the selected frequency and receipt email", async ({
  page,
}) => {
  let sent: Record<string, unknown> = {};
  await page.route("**/api/donations", (route) => {
    sent = route.request().postDataJSON();
    return route.fulfill({
      json: { url: "https://checkout.stripe.com/c/pay/unit-donation-checkout" },
    });
  });
  await page.goto("/donate");
  await page.getByLabel("Monthly", { exact: true }).check();
  await page.getByLabel("Other", { exact: true }).check();
  await page.getByLabel("Custom amount (USD)").fill("25.50");
  await page.getByLabel("Email for your receipt").fill("donor@example.com");
  await page
    .getByRole("button", { name: "Continue to secure checkout" })
    .click();
  await expect(page).toHaveURL(
    "https://checkout.stripe.com/c/pay/unit-donation-checkout",
  );
  expect(sent).toMatchObject({
    amount: "25.50",
    frequency: "Monthly",
    email: "donor@example.com",
  });
});
test("newsletter copy stays focused on FedFam and embeds its existing form", async ({
  page,
}) => {
  await page.route("**/api/catalog", (route) =>
    route.fulfill({
      json: { product, checkoutReady: true, newsletterReady: true },
    }),
  );
  await page.route("**/api/newsletter-form", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><html lang='en'><head><title>FedFam signup test fixture</title></head><body><main><h1>Subscribe to FedFam</h1></main></body></html>",
    }),
  );
  await page.goto("/newsletter-sign-up");
  await expect(page.getByTitle("FedFam newsletter signup")).toBeVisible();
  await expect(page.locator("main")).not.toContainText("handled by Wix");
  await expect(page.locator("main")).not.toContainText(
    "Confirm your email to finish",
  );
  await expect(
    page.locator("footer").getByRole("link", { name: "Privacy", exact: false }),
  ).toBeVisible();
});
test("a paid return with incomplete delivery data asks for follow-up without suggesting another payment", async ({
  page,
}) => {
  await page.route("**/api/orders/status?*", (route) =>
    route.fulfill({
      json: {
        id: "unit-paid-incomplete",
        kind: "pin",
        quantity: 1,
        amount: 1200,
        frequency: "One time",
        status: "paid",
        deliveryDetailsComplete: false,
      },
    }),
  );
  await page.goto("/checkout/return?session_id=cs_test_unit_incomplete");
  await expect(page.locator("main")).toContainText("Payment confirmed.");
  await expect(page.locator("main")).toContainText(
    "complete your delivery details",
  );
  await expect(
    page.getByRole("button", { name: "Refresh payment status" }),
  ).toHaveCount(0);
});
test("changing checkout references clears the previous confirmation", async ({
  page,
}) => {
  await page.route("**/api/orders/status?*", async (route) => {
    const id = new URL(route.request().url()).searchParams.get("session_id");
    if (id?.endsWith("pending"))
      await new Promise((resolve) => setTimeout(resolve, 500));
    return route.fulfill({
      json: {
        id: id || "test",
        kind: "pin",
        quantity: 1,
        amount: 1200,
        frequency: "One time",
        status: id?.endsWith("pending") ? "awaiting_payment" : "paid",
      },
    });
  });
  await page.goto("/checkout/return?session_id=cs_test_unit_paid");
  await expect(page.locator("main")).toContainText("Payment confirmed.");
  await page.evaluate(() => {
    history.pushState(
      null,
      "",
      "/checkout/return?session_id=cs_test_unit_pending",
    );
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.locator("main")).toContainText("Checking with Stripe");
  await expect(page.locator("main")).not.toContainText("Payment confirmed.");
  await expect(page.locator("main")).toContainText(
    "Payment has not yet been confirmed.",
  );
});
test("no provider readiness means no usable payment button", async ({
  page,
}) => {
  await page.route("**/api/catalog", (route) =>
    route.fulfill({
      json: { product, checkoutReady: false, newsletterReady: false },
    }),
  );
  for (const path of ["/shop", "/donate"]) {
    await page.goto(path);
    await expect(
      page.getByRole("button", { name: "Stripe checkout unavailable" }),
    ).toBeDisabled();
  }
});
test("a checkout return does not imply payment success", async ({ page }) => {
  await page.route("**/api/orders/status?*", (route) =>
    route.fulfill({
      json: {
        id: "unit-order",
        kind: "pin",
        quantity: 1,
        amount: 1200,
        frequency: "One time",
        status: "awaiting_payment",
      },
    }),
  );
  await page.goto(
    "/checkout/return?session_id=cs_test_unit_checkout_reference",
  );
  await expect(page.locator("main")).toContainText(
    "Payment has not yet been confirmed.",
  );
  await expect(page.locator("main")).not.toContainText("Payment confirmed.");
});
for (const width of [390, 1440])
  test(
    "private order editing is accessible at " + width + "px",
    async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      let authenticated = false,
        updated: Record<string, unknown> = {},
        stock = 100;
      const order = {
        id: "unit-order",
        kind: "pin",
        quantity: 2,
        amount_cents: 2400,
        currency: "usd",
        frequency: "One time",
        status: "paid",
        customer_name: "Sample Buyer",
        customer_email: "buyer@example.com",
        customer_phone: "+12025550123",
        shipping_json: JSON.stringify({
          line1: "1 Test Street",
          city: "Testville",
          state: "VA",
          postal_code: "00000",
          country: "US",
        }),
        created_at: 1800000000,
        fulfillment_status: "unfulfilled",
        tracking: "",
        notes: "",
        stripe_session_id: "cs_unit_reference",
      };
      await page.route("**/api/admin/**", (route) => {
        const url = new URL(route.request().url()),
          method = route.request().method();
        if (url.pathname.endsWith("/login")) {
          authenticated = true;
          return route.fulfill({ json: { authenticated: true } });
        }
        if (!authenticated)
          return route.fulfill({
            status: 401,
            json: { message: "Sign in to view the order dashboard." },
          });
        if (url.pathname.endsWith("/logout")) {
          authenticated = false;
          return route.fulfill({ json: { authenticated: false } });
        }
        if (url.pathname.endsWith("/inventory")) {
          stock = route.request().postDataJSON().stock;
          return route.fulfill({ json: { stock } });
        }
        if (method === "PATCH") {
          updated = route.request().postDataJSON();
          return route.fulfill({ json: { updated: true } });
        }
        return route.fulfill({
          json: {
            orders: [order],
            stock,
            reserved: 0,
            stripeAccount: "acct_unit_fedfam",
          },
        });
      });
      await page.goto("/admin/orders");
      await page
        .getByLabel("Password", { exact: true })
        .fill("fixture-admin-password");
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await expect(page.locator(".admin-orders")).toContainText("Sample Buyer");
      await expect(page.locator("address")).toContainText("1 Test Street");
      await page
        .getByLabel("Fulfillment", { exact: true })
        .selectOption("fulfilled");
      await page.getByLabel("Tracking reference").fill("TRACK-UNIT-123");
      await page.getByLabel("Internal notes").fill("Packed for delivery.");
      await page.getByRole("button", { name: "Save order" }).click();
      await expect(
        page.getByRole("status").filter({ hasText: "Order updated." }),
      ).toBeVisible();
      expect(updated).toMatchObject({
        fulfillment_status: "fulfilled",
        tracking: "TRACK-UNIT-123",
        notes: "Packed for delivery.",
      });
      await page.getByLabel("Available stock").fill("75");
      await page.getByLabel("Reason for adjustment").fill("Verified recount");
      await page.getByRole("button", { name: "Update stock" }).click();
      await expect(page.getByLabel("Available stock")).toHaveValue("75");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(result.violations).toEqual([]);
      await page.screenshot({
        path: "docs/screenshots/orders-" + width + ".png",
        fullPage: true,
      });
      await page.getByRole("button", { name: "Sign out", exact: true }).click();
      await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
      await expect(page.locator("main")).not.toContainText("Sample Buyer");
      expect(
        await page.evaluate(() => [localStorage.length, sessionStorage.length]),
      ).toEqual([0, 0]);
    },
  );
test("commerce pages preserve the editorial theme on mobile and desktop", async ({
  page,
}) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const path of ["/shop", "/donate"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.getByLabel("Email for your receipt")).toBeEnabled();
      await page.screenshot({
        path: "docs/screenshots/" + path.slice(1) + "-" + width + ".png",
        fullPage: true,
      });
    }
  }
});
