import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const plugin = "https://www.facebook.com/plugins/page.php?*";
const fixture =
  "<!doctype html><html lang='en'><head><title>Facebook frame test fixture</title></head><body><main><h1>Embedded timeline test fixture</h1></main></body></html>";

test.beforeEach(async ({ page }) => {
  // Deterministic UI tests; the real Facebook feed is verified separately.
  await page.route(plugin, (route) =>
    route.fulfill({ contentType: "text/html", body: fixture }),
  );
});

test("official Page timeline is embedded in the requested section with separate Page and group links", async ({
  page,
}) => {
  await page.goto("/");
  const section = page.locator("#national-facebook");
  const frame = section.getByTitle("FedFam Facebook Page timeline");
  await expect(frame).toBeVisible();
  const source = new URL((await frame.getAttribute("src"))!);
  expect(source.origin + source.pathname).toBe(
    "https://www.facebook.com/plugins/page.php",
  );
  expect(source.searchParams.get("href")).toBe(
    "https://www.facebook.com/2285419935113256",
  );
  expect(source.searchParams.get("tabs")).toBe("timeline");
  expect(source.searchParams.get("height")).toBe("700");
  expect(
    await section.evaluate(
      (el) =>
        el.previousElementSibling?.classList.contains("resource-desk") &&
        el.nextElementSibling?.classList.contains("story-section"),
    ),
  ).toBe(true);
  await expect(
    section.getByRole("link", { name: "Visit the Facebook Page" }),
  ).toHaveAttribute("href", "https://www.facebook.com/2285419935113256");
  await expect(
    section.getByRole("link", { name: "Join the national group" }),
  ).toHaveAttribute("href", "https://www.facebook.com/groups/fedfam");
  await expect(
    section.getByRole("link", { name: "Visit the Facebook Page" }),
  ).toHaveAttribute("rel", "noopener noreferrer");
  await expect(section).not.toContainText("saved snapshot");
});

test("Refresh feed creates a new Facebook timeline request", async ({
  page,
}) => {
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().startsWith("https://www.facebook.com/plugins/page.php?"))
      requests++;
  });
  await page.goto("/");
  const section = page.locator("#national-facebook");
  await expect(section.getByRole("status")).toContainText(
    "Scroll inside the feed",
  );
  const before = requests;
  await section.getByRole("button", { name: "Refresh feed" }).click();
  await expect.poll(() => requests).toBe(before + 1);
  await expect(section.getByRole("status")).toContainText(
    "Scroll inside the feed",
  );
});

test("plugin width follows its container across mobile and desktop viewports", async ({
  page,
}) => {
  await page.goto("/");
  for (const width of [375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const section = page.locator("#national-facebook");
    const expected = await section
      .locator(".facebook-live-container")
      .evaluate((el) =>
        Math.min(500, Math.floor(el.getBoundingClientRect().width)),
      );
    await expect(section.locator("iframe")).toHaveAttribute(
      "width",
      String(expected),
    );
    const source = new URL(
      (await section.locator("iframe").getAttribute("src"))!,
    );
    expect(source.searchParams.get("width")).toBe(String(expected));
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("direct navigation and refresh remain available when Facebook is blocked", async ({
  page,
}) => {
  await page.unroute(plugin);
  await page.route(plugin, (route) => route.abort("blockedbyclient"));
  await page.goto("/");
  const section = page.locator("#national-facebook");
  await expect(
    section.getByRole("link", { name: "Visit the Facebook Page" }),
  ).toBeVisible();
  await expect(
    section.getByRole("link", { name: "Join the national group" }),
  ).toBeVisible();
  await expect(
    section.getByRole("link", { name: "open the Page on Facebook" }),
  ).toBeVisible();
  await expect(
    section.getByRole("button", { name: "Refresh feed" }),
  ).toBeEnabled();
  await expect(section).toContainText("If the feed is blank or unavailable");
});

test("the mobile section and iframe have accessible names and controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#national-facebook iframe")).toBeVisible();
  const result = await new AxeBuilder({ page })
    .include("#national-facebook")
    .analyze();
  expect(result.violations).toEqual([]);
});
