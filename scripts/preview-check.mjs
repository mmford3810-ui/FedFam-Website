import { chromium } from "@playwright/test";
import fs from "node:fs";
const response = await fetch("http://127.0.0.1:5174/");
if (response.status !== 200)
  throw Error("Local development server did not return HTTP 200.");
const browser = await chromium.launch();
const page = await browser.newPage();
fs.mkdirSync("docs/screenshots", { recursive: true });
for (const [path, width] of [
  ["/", 1440],
  ["/resources", 1440],
  ["/donate", 1440],
  ["/stategroups", 390],
  ["/donate", 390],
]) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto("http://127.0.0.1:5174" + path);
  await page.locator("h1").waitFor({ state: "visible" });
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
    path: `docs/screenshots/${path === "/" ? "home-preview" : path.slice(1)}-${width}.png`,
    fullPage: path !== "/",
  });
  console.log("Verified", path, width);
}
await browser.close();
console.log("Development server returned HTTP 200; preview screenshots saved.");
