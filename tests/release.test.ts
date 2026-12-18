import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";

function problems(env: Record<string, string>) {
  return JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        'import {readFileSync} from "node:fs"; import {productionProblems} from "./scripts/check-production.mjs"; process.stdout.write(JSON.stringify(productionProblems(JSON.parse(readFileSync(0,"utf8")))));',
      ],
      { input: JSON.stringify(env), encoding: "utf8", windowsHide: true },
    ),
  );
}
const configured = {
  VITE_PUBLIC_ORIGIN: "https://www.fedfam.org",
  VITE_NEWSLETTER_SIGNUP_URL: "https://newsletter.fedfam.org/subscribe",
  VITE_SHOP_URL: "https://shop.fedfam.org",
  VITE_MEMBER_LOGIN_URL: "https://members.fedfam.org/sign-in",
  VITE_DONATIONS_ENABLED: "false",
};
it("blocks production without the required services", () =>
  expect(problems({})).toHaveLength(5));
it("allows explicitly deferred Stripe with configured newsletter, shop and membership", () =>
  expect(problems(configured)).toEqual([]));
it("rejects signup loops, insecure destinations and public secrets", () => {
  expect(
    problems({
      ...configured,
      VITE_NEWSLETTER_SIGNUP_URL: "https://www.fedfam.org/newsletter-sign-up",
    }),
  ).toContain(
    "The newsletter signup URL must not point back to this signup page.",
  );
  expect(
    problems({ ...configured, VITE_SHOP_URL: "http://shop.fedfam.org" }),
  ).not.toEqual([]);
  expect(
    problems({ ...configured, VITE_STRIPE_SECRET_KEY: "not-a-real-secret" }),
  ).not.toEqual([]);
});
it("requires a same-origin API when Stripe is enabled", () => {
  expect(problems({ ...configured, VITE_DONATIONS_ENABLED: "true" })).toContain(
    "Connect the Stripe checkout API before enabling donations.",
  );
});

function buildProblems(env: Record<string, string>) {
  return JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        'import {readFileSync} from "node:fs"; import {productionBuildProblems} from "./scripts/check-production.mjs"; process.stdout.write(JSON.stringify(productionBuildProblems(JSON.parse(readFileSync(0,"utf8")))));',
      ],
      { input: JSON.stringify(env), encoding: "utf8", windowsHide: true },
    ),
  );
}
it("builds static production assets with unconnected services documented as action items", () => {
  expect(
    buildProblems({
      VITE_PUBLIC_ORIGIN: "https://www.fedfam.org",
      VITE_DONATIONS_ENABLED: "false",
    }),
  ).toEqual([]);
  expect(
    problems({
      VITE_PUBLIC_ORIGIN: "https://www.fedfam.org",
      VITE_DONATIONS_ENABLED: "false",
    }),
  ).toHaveLength(3);
});
it("still rejects insecure, looping, or secret-bearing production configuration", () => {
  expect(
    buildProblems({
      ...configured,
      VITE_SHOP_URL: "https://www.fedfam.org/shop",
    }),
  ).not.toEqual([]);
  expect(
    buildProblems({
      ...configured,
      VITE_NEWSLETTER_ENDPOINT: "https://outside.invalid/collect",
    }),
  ).not.toEqual([]);
  expect(
    buildProblems({
      ...configured,
      VITE_PROVIDER_API_KEY: "not-a-real-secret",
    }),
  ).not.toEqual([]);
});
it("rejects hosted donation links that would lead back to the replacement", () => {
  expect(
    buildProblems({
      ...configured,
      VITE_DONATION_URL: "https://www.fedfam.org/donate",
    }),
  ).not.toEqual([]);
  expect(
    buildProblems({
      ...configured,
      VITE_DONATION_URL: "http://giving.fedfam.org/donate",
    }),
  ).not.toEqual([]);
  expect(
    buildProblems({
      ...configured,
      VITE_DONATION_URL: "https://giving.fedfam.org/donate",
    }),
  ).toEqual([]);
});
