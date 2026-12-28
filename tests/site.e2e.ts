import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { pages } from "../src/content/pages";
import archives from "../src/content/archives.json" with { type: "json" };
import resourceData from "../src/content/resources.json" with { type: "json" };
test.beforeEach(async ({ page }) => {
  await page.route("**/api/catalog", (route) =>
    route.fulfill({
      json: {
        product: {
          id: "pin",
          name: "FedFam Custom Lapel Pin",
          price_cents: 1200,
          currency: "usd",
          stock: 100,
          shipping_cents: 0,
        },
        checkoutReady: true,
        newsletterReady: true,
      },
    }),
  );
  await page.route("**/api/admin/session", (route) =>
    route.fulfill({
      status: 401,
      json: { message: "Sign in to view the order dashboard." },
    }),
  );
  await page.route("**/api/newsletter-form", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><html lang='en'><head><title>FedFam newsletter signup fixture</title></head><body><main><h1>FedFam newsletter signup</h1><form><label>Email <input type='email' name='email'></label><button>Subscribe</button></form></main></body></html>",
    }),
  );
  // Keep site regression checks independent of third-party network availability.
  await page.route("https://www.facebook.com/plugins/page.php?*", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><html lang='en'><head><title>Facebook frame test fixture</title></head><body><main><h1>Embedded timeline test fixture</h1></main></body></html>",
    }),
  );
});
test("homepage presents mission, pillars, and honest facts", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "You serve our nation.",
  );
  await expect(page.getByText("31 communities", { exact: true })).toBeVisible();
  for (const p of ["Connections", "Outreach", "Resources", "Wellness"])
    await expect(
      page.locator("main").getByRole("heading", { name: p, exact: true }),
    ).toBeVisible();
  await expect(page.locator("main")).not.toContainText("60,000");
  await expect(page.locator("meta[name=robots]")).toHaveAttribute(
    "content",
    process.env.TEST_STAGING === "true" ? "noindex,nofollow" : "index,follow",
  );
});
test("desktop dropdowns navigate and close with Escape", async ({ page }) => {
  await page.goto("/");
  const summary = page
    .locator(".desktop-nav summary")
    .filter({ hasText: "Resources" });
  await summary.click();
  await expect(
    page
      .locator(".desktop-nav")
      .getByRole("link", { name: "All resources", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(summary).toBeFocused();
  await expect(
    page.locator(".desktop-nav details").first(),
  ).not.toHaveAttribute("open");
  await summary.click();
  await page
    .locator(".desktop-nav")
    .getByRole("link", { name: "Financial resources", exact: true })
    .click();
  await expect(page).toHaveURL(/category=Financial/);
  await expect(page.getByLabel("Category", { exact: true })).toHaveValue(
    "Financial Assistance",
  );
});
test("mobile menu traps focus, closes, and navigates", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const open = page.getByRole("button", { name: "Open navigation menu" });
  await open.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  expect(
    await page.evaluate(() => !!document.activeElement?.closest("dialog")),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(open).toBeFocused();
  await open.click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "State & regional groups" })
    .click();
  await expect(page).toHaveURL("/stategroups");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});
test("resource keyword, category, audience, and archive filters combine", async ({
  page,
}) => {
  await page.goto("/resources");
  await page.getByLabel("Search resources").fill("unemployment");
  await expect(page.locator(".resource-card")).toHaveCount(1);
  await page
    .getByLabel("Category", { exact: true })
    .selectOption("Unemployment");
  await page.getByLabel("Who is this for?").selectOption("Federal employees");
  await expect(page.locator(".resource-card")).toHaveCount(1);
  await page.getByLabel("Search resources").fill("zzzzmissing");
  await expect(
    page.getByRole("heading", { name: "No matches yet" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear filters", exact: true })
    .first()
    .click();
  await expect(page.getByLabel("Search resources")).toBeEmpty();
  await expect(page.locator(".resource-card .historical")).toHaveCount(0);
  await page
    .getByLabel("Category", { exact: true })
    .selectOption("Historical Resources");
  expect(await page.locator(".resource-card").count()).toBeGreaterThan(10);
  await expect(page.locator(".resource-card .historical").first()).toHaveText(
    "Historical",
  );
});
test("community directory supports search, regions, empty results, and reset", async ({
  page,
}) => {
  await page.goto("/stategroups");
  await expect(page.locator(".community-card")).toHaveCount(31);
  await page.getByLabel("Search communities").fill("virginia");
  await expect(page.locator(".community-card")).toHaveCount(2);
  await page.getByLabel("Region", { exact: true }).selectOption("West");
  await expect(
    page.getByRole("heading", { name: "No matches yet" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear filters", exact: true })
    .first()
    .click();
  await expect(page.locator(".community-card")).toHaveCount(31);
  await page.getByLabel("Search communities").fill("DMV");
  await expect(page.locator(".community-card a")).toHaveAttribute(
    "href",
    "https://www.facebook.com/groups/fedfamDMV",
  );
});
test("global search finds media, communities, and empty results", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: "Search FedFam", exact: true })
    .first()
    .click();
  await page.getByLabel("What are you looking for?").fill("Love Rutledge");
  await expect(page.locator(".search-results")).toContainText("Love Rutledge");
  await page.getByLabel("What are you looking for?").fill("Virginia");
  await expect(page.locator(".search-results")).toContainText("Community");
  await page.getByLabel("What are you looking for?").fill("Federal Benefits");
  await expect(page.locator(".search-results")).toContainText(
    "Historical resource",
  );
  await page.getByLabel("What are you looking for?").fill("zzz-nothing-here");
  await expect(
    page.getByRole("heading", { name: "No matches yet" }),
  ).toBeVisible();
});
test("newsletter stays on the branded signup page with the existing Wix form embedded", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto("/newsletter-sign-up");
  expect(
    (await page.locator("main iframe").boundingBox())!.width,
  ).toBeGreaterThanOrEqual(330);
  await expect(page.locator("main iframe")).toHaveAttribute(
    "src",
    "/api/newsletter-form",
  );
  await expect(
    page
      .frameLocator('iframe[title="FedFam newsletter signup"]')
      .getByRole("heading", { name: "FedFam newsletter signup" }),
  ).toBeVisible();
  await expect(
    page
      .locator("footer")
      .getByRole("link", { name: "Subscribe to the newsletter" }),
  ).toHaveAttribute("href", "/newsletter-sign-up");
  for (const selector of ["a[href]", "iframe[src]"])
    expect(
      await page
        .locator(selector)
        .evaluateAll((nodes) => nodes.map((node) => node.outerHTML).join("")),
    ).not.toMatch(/jcoleman|jasoncoleman/i);
  expect(
    await page.evaluate(() => [
      localStorage.length,
      sessionStorage.length,
      document.cookie,
    ]),
  ).toEqual([0, 0, ""]);
});
test("donations use native Stripe checkout alongside verified Venmo and Zelle details", async ({
  page,
}) => {
  await page.goto("/donate");
  await expect(
    page.getByRole("button", { name: "Continue to secure checkout" }),
  ).toBeEnabled();
  await expect(
    page.getByRole("link", { name: "Give with Venmo" }),
  ).toHaveAttribute("href", "https://venmo.com/u/Fed_Fam");
  await expect(page.locator("main")).toContainText("FEDFAM INC");
  await expect(page.locator("main")).toContainText("info@fedfam.org");
  await expect(
    page.locator('main a[href="https://www.fedfam.org/donate"]'),
  ).toHaveCount(0);
  await expect(page.locator('input[autocomplete="cc-number"]')).toHaveCount(0);
});
test("shop offers the verified pin and separate TeePublic fulfillment", async ({
  page,
}) => {
  await page.goto("/shop");
  await expect(page.locator(".pin-store")).toHaveCount(1);
  await expect(page.locator("main")).toContainText("$12.00");
  await expect(page.locator("main")).toContainText("100 available");
  await expect(
    page.getByRole("button", { name: "Order securely with Stripe" }),
  ).toBeEnabled();
  await expect(
    page.getByRole("link", { name: "Shop T-shirts on TeePublic" }),
  ).toHaveAttribute("href", "https://www.teepublic.com/user/fedfam");
  await expect(page.locator("main")).not.toContainText(/mug/i);
});
test("all public routes are free of development and review copy", async ({
  page,
}) => {
  for (const path of [
    ...pages.map((p) => p.path),
    ...archives.map((a) => a.path),
  ]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.locator("body").innerText(), path).not.toMatch(
      /\b(?:demo|demonstration|stakeholder|draft privacy|draft accessibility|simulated signup|proposed pathway|pending approval)\b/i,
    );
  }
});

test("contact links and independence disclaimer are preserved", async ({
  page,
}) => {
  await page.goto("/contact");
  await expect(
    page.locator('main a[href="mailto:info@fedfam.org"]'),
  ).toBeVisible();
  await expect(page.locator('main a[href="tel:+18886279035"]')).toBeVisible();
  await expect(page.locator("footer")).toContainText(
    "not an official representative or affiliate",
  );
});
test("404 and legacy pages have appropriate destinations", async ({ page }) => {
  await page.goto("/something-that-does-not-exist");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "We couldn’t find this page",
  );
  await page.goto("/copy-of-home");
  await expect(page).toHaveURL("/");
  await page.goto("/copy-of-georgia");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Illinois",
  );
  await expect(page.locator("main")).toContainText("Historical only");
  await page.goto("/dashboard");
  await expect(page.locator("main input[type=password]")).toHaveCount(0);
});
test("skip link and keyboard-only navigation work", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Find resources", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/resources");
});
test("all primary pages have unique metadata, one H1, valid internal links, and loaded images", async ({
  page,
}) => {
  const known = new Set([
    ...pages.map((p) => p.path),
    ...archives.map((a) => a.path),
    "/copy-of-home",
  ]);
  const titles = new Set();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const p of pages) {
    await page.goto(p.path);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(`${p.title} | FedFam`);
    titles.add(await page.title());
    const hrefs = await page
      .locator('a[href^="/"]')
      .evaluateAll((as) => as.map((a) => a.getAttribute("href") || ""));
    for (const href of hrefs)
      expect(
        known.has(new URL(href, "http://local").pathname),
        `${p.path} -> ${href}`,
      ).toBe(true);
    expect(
      await page
        .locator("img")
        .evaluateAll((imgs) =>
          imgs.every(
            (i) =>
              (i as HTMLImageElement).complete &&
              (i as HTMLImageElement).naturalWidth > 0,
          ),
        ),
    ).toBe(true);
  }
  expect(titles.size).toBe(pages.length);
  expect(errors).toEqual([]);
});
for (const width of [375, 390, 768, 1024, 1440, 1920])
  test(`all primary routes fit a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    for (const p of pages) {
      await page.goto(p.path);
      await expect(page.locator("h1")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        `${width}px ${p.path} overflow`,
      ).toBe(true);
    }
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("You serve our nation.");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((i) => {
          i.loading = "eager";
          return i.decode();
        }),
      );
    });
    await page.screenshot({
      path: `docs/screenshots/home-${width}.png`,
      fullPage: true,
    });
  });
for (const width of [390, 1440])
  test(`WCAG automated checks for all primary pages at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(90000); // This test scans every public route, rather than one page.
    await page.setViewportSize({ width, height: 1000 });
    for (const p of pages) {
      await page.goto(p.path);
      await expect(page.locator("h1")).toBeVisible();
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        result.violations,
        `${p.path}: ${JSON.stringify(result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })))}`,
      ).toEqual([]);
    }
  });
test("mobile menu and native Stripe donation form pass automated accessibility checks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.keyboard.press("Escape");
  await page.goto("/donate");
  await expect(
    page.getByRole("button", { name: "Continue to secure checkout" }),
  ).toBeVisible();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
});
test("all historical state routes preserve labels and readable source records", async ({
  page,
}) => {
  for (const archive of archives) {
    await page.goto(archive.path);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      archive.name,
    );
    await expect(page.locator("main")).toContainText("Historical only");
    if (archive.entries.length)
      expect(
        await page.locator(".archived-entries li").count(),
      ).toBeGreaterThan(0);
    await expect(page.locator("h1")).toHaveCount(1);
  }
});
test("semantic legacy aliases lead to the right subjects and products", async ({
  page,
}) => {
  for (const [source, destination] of [
    ["/clients", "/community"],
    ["/copy-of-outreach", "/resources"],
    ["/copy-of-resources", "/resources?category=Health+and+Wellness"],
    ["/copy-of-connections", "/about#pillars"],
    ["/product-page/fedfam-custom-lapel-pin", "/shop#pin"],
  ]) {
    await page.goto(source);
    await expect(page).toHaveURL(destination);
    await expect(page.locator("h1")).toBeVisible();
  }
  await page.goto("/resources?category=Historical+Resources");
  for (const resource of resourceData.filter(
    (r) => r.linkStatus === "unavailable",
  )) {
    const card = page.locator(`#${resource.id}`);
    await expect(card.getByRole("link")).toHaveAttribute(
      "href",
      "https://www.fedfam.org/shutdownresources",
    );
  }
});

test("Pages trailing-slash routes retain correct content and metadata", async ({
  page,
}) => {
  await page.goto("/about/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page).toHaveTitle("About FedFam | FedFam");
  const archive = archives[0];
  await page.goto(archive.path + "/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page).toHaveTitle(
    archive.name + " — Historical archive | FedFam",
  );
  await expect(page.locator("main")).not.toContainText("Page not found");
});

test("member access is coming soon with no legacy sign-in", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Coming soon.", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator("main a[href='https://www.fedfam.org/dashboard']"),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Sign in to your account", exact: true }),
  ).toHaveCount(0);
});
test("newsletter panel uses a compact frame at desktop and phone widths", async ({
  page,
}) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/newsletter-sign-up");
    const frame = page.getByTitle("FedFam newsletter signup");
    await expect(frame).toBeVisible();
    expect((await frame.boundingBox())!.height).toBe(width === 390 ? 460 : 400);
  }
});
