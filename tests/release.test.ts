import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
function problems(env: Record<string, string>, fn = "productionBuildProblems") {
  return JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        'import{readFileSync}from"node:fs";import{' +
          fn +
          ' as check}from"./scripts/check-production.mjs";process.stdout.write(JSON.stringify(check(JSON.parse(readFileSync(0,"utf8")))));',
      ],
      { input: JSON.stringify(env), encoding: "utf8", windowsHide: true },
    ),
  );
}
const configured = {
  VITE_PUBLIC_ORIGIN: "https://www.fedfam.org",
  VITE_MEMBER_LOGIN_URL: "https://members.fedfam.org/sign-in",
};
it("builds the Worker frontend without embedding provider secrets", () =>
  expect(problems({ VITE_PUBLIC_ORIGIN: "https://www.fedfam.org" })).toEqual(
    [],
  ));
it("rejects invalid canonical origins", () => {
  for (const origin of [
    "http://www.fedfam.org",
    "https://www.fedfam.org/path",
    "https://fixture:fixture-password@www.fedfam.org",
    "https://example.com",
  ])
    expect(problems({ VITE_PUBLIC_ORIGIN: origin }).length).toBeGreaterThan(0);
});
it("rejects public credentials", () =>
  expect(
    problems({ ...configured, VITE_STRIPE_SECRET_KEY: "not-a-real-secret" }),
  ).not.toEqual([]));
it("rejects member sign-in loops", () =>
  expect(
    problems({
      ...configured,
      VITE_MEMBER_LOGIN_URL: "https://www.fedfam.org/dashboard",
    }),
  ).not.toEqual([]));
it("rejects obsolete hosted store and donation configuration", () => {
  for (const key of [
    "VITE_SHOP_URL",
    "VITE_DONATION_URL",
    "VITE_NEWSLETTER_SIGNUP_URL",
  ])
    expect(
      problems({ ...configured, [key]: "https://old.fedfam.org" }),
    ).not.toEqual([]);
});
it("allows launch with member access intentionally marked coming soon", () => {
  expect(
    problems(
      { VITE_PUBLIC_ORIGIN: "https://www.fedfam.org" },
      "productionProblems",
    ),
  ).toHaveLength(0);
  expect(problems(configured, "productionProblems")).toEqual([]);
});
