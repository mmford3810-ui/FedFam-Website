import type { D1Database } from "@cloudflare/workers-types";
export interface Env {
  DB?: D1Database;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  EXPECTED_STRIPE_ACCOUNT: string;
  SITE_ORIGIN: string;
  ADMIN_PASSWORD_HASH?: string;
  WIX_NEWSLETTER_FORM_URL?: string;
}
export interface Order {
  id: string;
  request_key: string;
  kind: "pin" | "donation";
  quantity: number;
  amount_cents: number;
  currency: string;
  frequency: "One time" | "Monthly" | "Yearly";
  status: string;
  stripe_session_id: string | null;
  checkout_url: string | null;
  payment_intent_id: string | null;
  subscription_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  shipping_json: string | null;
  reserved: number;
  created_at: number;
  updated_at: number;
  expires_at: number;
  paid_at: number | null;
  fulfillment_status: string;
  tracking: string;
  notes: string;
}
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function json(value: unknown, status = 200, extra: HeadersInit = {}) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      ...extra,
    },
  });
}
export function database(env: Env) {
  if (!env.DB)
    throw new HttpError(
      503,
      "Order services are being connected. Please try again later.",
    );
  return env.DB;
}
export async function readText(request: Request, maximum: number) {
  if (Number(request.headers.get("content-length")) > maximum)
    throw new HttpError(413, "Request is too large.");
  if (!request.body) return "";
  const reader = request.body.getReader(),
    chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maximum) {
        await reader.cancel();
        throw new HttpError(413, "Request is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new HttpError(400, "Invalid text encoding.");
  }
}
export async function body(request: Request): Promise<Record<string, unknown>> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    throw new HttpError(415, "Send a JSON request.");
  const text = await readText(request, 16384);
  if (text.length > 16384) throw new HttpError(413, "Request is too large.");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new HttpError(400, "Invalid request.");
  }
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new HttpError(400, "Invalid request.");
  return value as Record<string, unknown>;
}
export function sameOrigin(request: Request, env: Env) {
  const origin = request.headers.get("origin");
  const allowed = new Set([new URL(request.url).origin, env.SITE_ORIGIN]);
  if (!origin || !allowed.has(origin))
    throw new HttpError(403, "This request must start on the FedFam website.");
}
export function text(value: unknown, maximum: number) {
  if (typeof value !== "string" || value.length > maximum)
    throw new HttpError(400, "Invalid text value.");
  return value.trim();
}
