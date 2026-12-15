import { chromium, expect } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";

// Run explicitly: this integration check contacts Facebook's real public plugin.
const directory = await fs.mkdtemp(path.join(tmpdir(), "fedfam-live-feed-"));
let child;
let browser;
try {
  await fs.cp("dist", path.join(directory, "site"), { recursive: true });
  await fs.copyFile(
    "scripts/client-preview-server.mjs",
    path.join(directory, "preview.mjs"),
  );
  child = spawn(process.execPath, ["preview.mjs", "--port", "5186"], {
    cwd: directory,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(Error("Client preview startup timed out")),
      10000,
    );
    child.once("error", reject);
    child.once("exit", (code) => {
      clearTimeout(timeout);
      reject(Error("Client preview exited: " + code));
    });
    child.stdout.on("data", (data) => {
      if (String(data).includes("preview is ready")) {
        clearTimeout(timeout);
        resolve();
      }
    });
  });
  browser = await chromium.launch();
  const page = await browser.newPage();
  const report = [];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    const response = await page.goto("http://127.0.0.1:5186/", {
      waitUntil: "domcontentloaded",
    });
    expect(response.headers()["content-security-policy"]).toContain(
      "frame-src 'self' https://www.facebook.com",
    );
    const section = page.locator("#national-facebook");
    const frame = page.frameLocator("#national-facebook iframe");
    await frame
      .getByText("FedFam", { exact: true })
      .first()
      .waitFor({ timeout: 25000 });
    await expect
      .poll(
        () =>
          frame
            .locator("body")
            .evaluate(() =>
              [...document.querySelectorAll("*")].some(
                (el) =>
                  el.scrollHeight > el.clientHeight + 100 &&
                  el.clientHeight > 100 &&
                  /auto|scroll/.test(getComputedStyle(el).overflowY),
              ),
            ),
        { timeout: 15000 },
      )
      .toBe(true);
    await section.locator("iframe").scrollIntoViewIfNeeded();
    const box = await section.locator("iframe").boundingBox();
    await frame.locator("body").evaluate(() => {
      const targets = [...document.querySelectorAll("*")].filter(
        (el) =>
          el.scrollHeight > el.clientHeight + 100 &&
          el.clientHeight > 100 &&
          /auto|scroll/.test(getComputedStyle(el).overflowY),
      );
      targets.sort(
        (a, b) =>
          b.scrollHeight - b.clientHeight - (a.scrollHeight - a.clientHeight),
      );
      targets[0].setAttribute("data-fedfam-scroll-check", "true");
    });
    const scrollTarget = frame.locator('[data-fedfam-scroll-check="true"]');
    await scrollTarget.hover();
    await page.mouse.wheel(0, 500);
    await expect
      .poll(() => scrollTarget.evaluate((el) => el.scrollTop > 0), {
        timeout: 8000,
      })
      .toBe(true);
    await section.locator("h2").click();
    await page.evaluate(() => document.fonts.ready);
    await section.screenshot({
      path: "docs/screenshots/facebook-live-" + width + ".png",
    });
    const entry = {
      width,
      pageIdentity: "FedFam verified in official plugin",
      iframeWidth: box.width,
      realTimelineScroll: true,
      clientCspAllowsEmbed: true,
    };
    report.push(entry);
    console.log(JSON.stringify(entry));
    let requested = false;
    const markReload = (request) => {
      if (
        request.url().startsWith("https://www.facebook.com/plugins/page.php?")
      )
        requested = true;
    };
    page.on("request", markReload);
    await section.getByRole("button", { name: "Refresh feed" }).click();
    await expect.poll(() => requested).toBe(true);
    await frame
      .getByText("FedFam", { exact: true })
      .first()
      .waitFor({ timeout: 25000 });
    page.off("request", markReload);
  }
  await page.goto("http://127.0.0.1:5175/mobile-preview.html", {
    waitUntil: "domcontentloaded",
  });
  const nested = page
    .frameLocator("iframe")
    .frameLocator("#national-facebook iframe");
  await nested
    .getByText("FedFam", { exact: true })
    .first()
    .waitFor({ timeout: 25000 });
  console.log("Verified real Facebook feed in the mobile preview link.");
  await fs.writeFile(
    "docs/facebook-live-verification.json",
    JSON.stringify(
      {
        verifiedAt: new Date().toISOString(),
        desktopAndMobile: report,
        mobilePreviewLink: true,
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  if (browser) await browser.close();
  if (child && child.exitCode === null) {
    const ended = new Promise((resolve) => child.once("exit", resolve));
    child.kill();
    await ended;
  }
  if (
    path.dirname(directory) === path.resolve(tmpdir()) &&
    path.basename(directory).startsWith("fedfam-live-feed-")
  ) {
    await fs.rm(directory, { recursive: true, force: true });
  }
}
