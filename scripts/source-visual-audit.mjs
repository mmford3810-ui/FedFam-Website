import { chromium } from "@playwright/test";
import fs from "node:fs";
fs.mkdirSync("docs/research/screenshots", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
const results = [];
for (const width of [390, 1440]) {
  await page.setViewportSize({ width, height: 1000 });
  for (const path of ["/", "/stategroups", "/shutdownresources"]) {
    try {
      const response = await page.goto("https://www.fedfam.org" + path, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      await page.screenshot({
        path: `docs/research/screenshots/${path === "/" ? "home" : path.slice(1)}-${width}.png`,
        fullPage: true,
      });
      results.push({
        path,
        width,
        status: response.status(),
        headings: await page.locator("h1,h2,h3").allTextContents(),
        horizontalOverflow: await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
      });
    } catch (e) {
      results.push({ path, width, error: e.message });
    }
  }
}
await browser.close();
fs.writeFileSync(
  "docs/research/visual-audit.json",
  JSON.stringify(results, null, 2),
);
console.log(
  JSON.stringify(
    results.map((r) => ({
      path: r.path,
      width: r.width,
      status: r.status,
      error: r.error,
    })),
    null,
    2,
  ),
);
