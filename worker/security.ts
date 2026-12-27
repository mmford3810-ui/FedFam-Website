import { body, database, HttpError, json, sameOrigin, type Env } from "./types";
const encoder = new TextEncoder();
export function hex(bytes: ArrayBuffer | Uint8Array) {
  return [...new Uint8Array(bytes)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
function unhex(value: string) {
  if (!/^[0-9a-f]+$/i.test(value) || value.length % 2)
    throw new Error("Invalid password hash.");
  return Uint8Array.from(value.match(/../g)!, (v) => parseInt(v, 16));
}
export async function digest(value: string) {
  return hex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}
export async function passwordHash(
  password: string,
  salt = crypto.getRandomValues(new Uint8Array(16)),
) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 },
    key,
    256,
  );
  return "pbkdf2:100000:" + hex(salt) + ":" + hex(bits);
}
export async function verifyPassword(password: string, expected: string) {
  const parts = expected.split(":");
  if (parts.length !== 4 || parts[0] !== "pbkdf2" || parts[1] !== "100000")
    return false;
  const actual = await passwordHash(password, unhex(parts[2]));
  // HMAC verification provides a constant-time comparison through Web Crypto.
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(parts[2]),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(expected),
  );
  return crypto.subtle.verify("HMAC", key, signature, encoder.encode(actual));
}
export async function rateLimit(
  request: Request,
  env: Env,
  purpose: string,
  maximum: number,
  seconds: number,
  now = Math.floor(Date.now() / 1000),
) {
  const ip = request.headers.get("cf-connecting-ip") || "local";
  const bucket =
    purpose + ":" + (await digest(ip)) + ":" + Math.floor(now / seconds);
  const row = await database(env)
    .prepare(
      "INSERT INTO rate_limits(bucket,hits,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits",
    )
    .bind(bucket, now + seconds)
    .first<{ hits: number }>();
  if (!row || row.hits > maximum)
    throw new HttpError(
      429,
      "Too many attempts. Please wait before trying again.",
    );
}
function cookieName(request: Request) {
  return new URL(request.url).protocol === "https:"
    ? "__Host-fedfam_admin"
    : "fedfam_admin";
}
function cookie(request: Request, value: string, age: number) {
  return (
    cookieName(request) +
    "=" +
    value +
    "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
    age +
    (new URL(request.url).protocol === "https:" ? "; Secure" : "")
  );
}
function tokenFrom(request: Request) {
  return (
    request.headers
      .get("cookie")
      ?.split(";")
      .map((v) => v.trim())
      .find((v) => v.startsWith(cookieName(request) + "="))
      ?.split("=")[1] || ""
  );
}
export async function requireAdmin(
  request: Request,
  env: Env,
  now = Math.floor(Date.now() / 1000),
) {
  const token = tokenFrom(request);
  if (!/^[0-9a-f]{64}$/.test(token))
    throw new HttpError(401, "Sign in to view the order dashboard.");
  const session = await database(env)
    .prepare(
      "SELECT expires_at FROM admin_sessions WHERE token_hash=? AND expires_at>?",
    )
    .bind(await digest(token), now)
    .first();
  if (!session)
    throw new HttpError(401, "Your session has expired. Please sign in again.");
}
export async function login(request: Request, env: Env) {
  sameOrigin(request, env);
  await rateLimit(request, env, "admin-login", 5, 900);
  if (!env.ADMIN_PASSWORD_HASH)
    throw new HttpError(503, "The private dashboard is being configured.");
  const value = await body(request);
  const password =
    typeof value.password === "string" && value.password.length <= 256
      ? value.password
      : "";
  if (!password || !(await verifyPassword(password, env.ADMIN_PASSWORD_HASH)))
    throw new HttpError(401, "Incorrect password.");
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await database(env)
    .prepare("INSERT INTO admin_sessions(token_hash,expires_at) VALUES(?,?)")
    .bind(await digest(token), Math.floor(Date.now() / 1000) + 28800)
    .run();
  return json({ authenticated: true }, 200, {
    "Set-Cookie": cookie(request, token, 28800),
  });
}
export async function logout(request: Request, env: Env) {
  sameOrigin(request, env);
  const token = tokenFrom(request);
  if (token)
    await database(env)
      .prepare("DELETE FROM admin_sessions WHERE token_hash=?")
      .bind(await digest(token))
      .run();
  return json({ authenticated: false }, 200, {
    "Set-Cookie": cookie(request, "", 0),
  });
}
