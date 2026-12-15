import { chromium } from "@playwright/test";
import fs from "node:fs";
const phase = process.argv[2] || "before";
const pages = JSON.parse(fs.readFileSync("src/content/pages.json", "utf8"));
const archives = JSON.parse(
  fs.readFileSync("src/content/archives.json", "utf8"),
);
const directory = `docs/design-audit/${phase}`;
fs.mkdirSync(directory, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
const results = [];
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: 1000 });
  for (const route of [
    ...pages,
    ...archives.map((a) => ({ path: a.path })),
    { path: "/not-a-real-page" },
  ]) {
    await page.goto("http://127.0.0.1:5174" + route.path);
    await page.locator("h1").waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((i) => {
          i.loading = "eager";
          return i.decode().catch(() => {});
        }),
      );
    });
    const audit = await page.evaluate(() => ({
      title: document.title,
      h1: document.querySelector("h1")?.textContent,
      icons: document.querySelectorAll("svg.lucide").length,
      contentIcons: document
        .querySelector("main")
        ?.querySelectorAll("svg.lucide").length,
      iconNames: [...document.querySelectorAll("main svg.lucide")].map((s) =>
        s.getAttribute("class"),
      ),
      cards: document.querySelectorAll(
        ".panel,.resource-card,.community-card,.help-card",
      ).length,
      overflow: document.documentElement.scrollWidth > innerWidth,
    }));
    results.push({ path: route.path, width, ...audit });
    await page.screenshot({
      path: `${directory}/${route.path === "/" ? "home" : route.path.slice(1).replaceAll("/", "_")}-${width}.png`,
      fullPage: true,
    });
  }
  console.log(
    phase,
    width,
    "scanned",
    pages.length + archives.length + 1,
    "routes",
  );
}
await browser.close();
fs.writeFileSync(
  `${directory}/inventory.json`,
  JSON.stringify(results, null, 2),
);
console.log("Completed", results.length, "route/viewport inspections.");
