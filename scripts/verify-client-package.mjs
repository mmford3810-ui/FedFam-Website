import { spawn } from "node:child_process";
import { request } from "node:http";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "@playwright/test";
const directory = resolve(
  "client-delivery/verification-extracted/FedFam-Client-Preview-2026-12-11",
);
const child = spawn(process.execPath, ["preview.mjs", "--port", "5184"], {
  cwd: directory,
  stdio: ["ignore", "pipe", "pipe"],
});
let browser;
let count = 0;
const checks = [];
const check = (name, fn) => {
  fn();
  checks.push(name);
  count++;
};
try {
  await new Promise((ok, fail) => {
    const timer = setTimeout(
      () => fail(Error("Preview startup timed out")),
      10000,
    );
    child.on("error", (e) => {
      clearTimeout(timer);
      fail(e);
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      fail(Error(`Preview stopped: ${code}`));
    });
    child.stdout.on("data", (data) => {
      if (data.toString().includes("preview is ready")) {
        clearTimeout(timer);
        ok();
      }
    });
  });
  const base = "http://127.0.0.1:5184";
  let response = await fetch(base);
  const html = await response.text();
  check("Homepage HTTP 200", () => assert.equal(response.status, 200));
  check("Demo noindex header", () =>
    assert.match(response.headers.get("x-robots-tag"), /noindex/),
  );
  check("Demo noindex HTML", () => assert.match(html, /noindex,nofollow/));
  response = await fetch(base + "/stategroups");
  check("Direct community route", () => assert.equal(response.status, 200));
  response = await fetch(base + "/assets/brand/fedfam-official.png");
  check("Local logo and correct MIME", () => {
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/png");
  });
  response = await fetch(base + "/assets/not-a-real-file.js");
  check("Missing asset remains 404", () => assert.equal(response.status, 404));
  response = await fetch(base + "/newsletter-sign-up", {
    method: "POST",
    body: "fictional",
  });
  check("Server rejects submissions", () => assert.equal(response.status, 405));
  const traversal = await new Promise((ok, fail) => {
    const r = request(
      { hostname: "127.0.0.1", port: 5184, path: "/%2e%2e%2fpreview.mjs" },
      (res) => {
        res.resume();
        ok(res.statusCode);
      },
    );
    r.on("error", fail);
    r.end();
  });
  check("Only packaged site files are served", () =>
    assert.equal(traversal, 403),
  );
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  const submissions = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.method() !== "GET") submissions.push(r.url());
  });
  await page.goto(base);
  await page.getByRole("heading", { level: 1 }).waitFor();
  check("Browser renders homepage", () => assert.equal(errors.length, 0));
  await page.goto(base + "/stategroups");
  await page.getByLabel("Search communities").fill("Virginia");
  await page.waitForFunction(
    () => document.querySelectorAll(".community-card").length === 2,
  );
  check("Community directory works in extracted ZIP", () => assert.ok(true));
  await page.goto(base + "/newsletter-sign-up");
  const form = page.locator("main form");
  await form.getByLabel("Email address").fill("demo@example.com");
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "Preview signup" }).click();
  await form.getByRole("status").waitFor();
  const signup = await form.getByRole("status").textContent();
  assert.match(signup, /not submitted or added/);
  await page.goto(base + "/donate");
  await page.getByRole("radio", { name: "Monthly", exact: true }).check();
  await page
    .locator("main")
    .getByRole("button", { name: "Preview donation" })
    .click();
  await page.locator("main [role=status]").waitFor();
  const donation = await page.locator("main [role=status]").textContent();
  check("Donation stays a demo", () =>
    assert.match(donation, /No financial transaction took place/),
  );
  check("Forms make no outgoing submissions", () =>
    assert.deepEqual(submissions, []),
  );
  check("No browser JavaScript errors", () => assert.deepEqual(errors, []));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  await page.getByRole("heading", { level: 1 }).waitFor();
  check("Mobile layout fits", () => assert.ok(true));
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await fs.writeFile(
    "client-delivery/PACKAGE-VERIFICATION.txt",
    `Verified the extracted ZIP with Node ${process.version} on Windows and Playwright Chromium.\n${count} checks passed:\n${checks.map((c) => "- " + c).join("\n")}\n\nMac startup instructions are supplied but were not executed on a Mac.\n`,
  );
  console.log(count, "client-package checks passed.");
} finally {
  await browser?.close();
  child.kill();
}
