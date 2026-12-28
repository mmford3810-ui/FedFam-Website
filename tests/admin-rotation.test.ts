import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { verifyPassword } from "../worker/security";
it("produces a random salted dashboard hash compatible with the live verifier", async () => {
  const fixture = "long-fixture-only-password";
  const code =
    'import{deriveAdminHash}from"./scripts/rotate-admin-password.mjs";let p="";for await(const c of process.stdin)p+=c;process.stdout.write(await deriveAdminHash(p));';
  const run = () =>
    execFileSync(process.execPath, ["--input-type=module", "-e", code], {
      input: fixture,
      encoding: "utf8",
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
  const first = run(),
    second = run();
  expect(first).not.toBe(second);
  expect(await verifyPassword(fixture, first)).toBe(true);
  expect(await verifyPassword("wrong-fixture-password", first)).toBe(false);
});
