import { webcrypto } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse } from "jsonc-parser";
export async function deriveAdminHash(password) {
  if (Array.from(password).length < 16 || password.length > 256)
    throw Error("Use a password of 16–256 characters. Nothing was changed.");
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const key = await webcrypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await webcrypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 },
    key,
    256,
  );
  return (
    "pbkdf2:100000:" +
    Buffer.from(salt).toString("hex") +
    ":" +
    Buffer.from(bits).toString("hex")
  );
}
async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
    config = parse(fs.readFileSync(path.join(root, "wrangler.jsonc"), "utf8"));
  if (
    config.name !== "fedfam-website" ||
    config.d1_databases?.[0]?.database_name !== "fedfam-orders"
  )
    throw Error(
      "This tool only rotates the existing FedFam website dashboard.",
    );
  let input = "";
  for await (const chunk of process.stdin) input += chunk;
  const hash = await deriveAdminHash(input.replace(/\r?\n$/, ""));
  input = "";
  const cli = path.join(root, "node_modules/wrangler/bin/wrangler.js");
  const rotated = spawnSync(
    process.execPath,
    [cli, "secret", "put", "ADMIN_PASSWORD_HASH", "--name", "fedfam-website"],
    { cwd: root, input: hash, encoding: "utf8", windowsHide: true },
  );
  if (rotated.status !== 0)
    throw Error(
      "Password rotation was not confirmed. Check your Cloudflare login and permissions; do not share the password or command output containing credentials.",
    );
  console.log("The dashboard password was rotated.");
  const revoked = spawnSync(
    process.execPath,
    [
      cli,
      "d1",
      "execute",
      "fedfam-orders",
      "--remote",
      "--command",
      "DELETE FROM admin_sessions",
    ],
    { cwd: root, stdio: "ignore", windowsHide: true },
  );
  if (revoked.status !== 0)
    throw Error(
      "The password changed, but existing sessions could not be revoked. In the FedFam D1 console, run DELETE FROM admin_sessions, then verify sign-in.",
    );
  console.log(
    "Existing dashboard sessions were signed out. Share the new password through your private password manager.",
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
