import { parse as parseJsonc } from "jsonc-parser";
import Stripe from "stripe";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  process.chdir(root);
  const config = parseJsonc(fs.readFileSync("wrangler.jsonc", "utf8"));
  let input = "";
  for await (const chunk of process.stdin) input += chunk;
  const key = input.trim();
  input = "";
  if (!/^(sk|rk)_live_[a-zA-Z0-9]+$/.test(key))
    throw Error(
      "Use a live Stripe server API key. Input is read from standard input; never pass it as a command-line argument.",
    );
  const stripe = new Stripe(key, { maxNetworkRetries: 2, timeout: 15000 });
  const account = await stripe.accounts.retrieveCurrent();
  if (account.id !== config.vars.EXPECTED_STRIPE_ACCOUNT)
    throw Error(
      "This key belongs to a different Stripe account. Nothing was changed.",
    );
  if (!account.charges_enabled)
    throw Error(
      "This Stripe account is not enabled to accept payments. Nothing was changed.",
    );
  const url = config.vars.SITE_ORIGIN + "/api/stripe/webhook";
  const endpoints = await stripe.webhookEndpoints.list({ limit: 100 });
  let endpoint;
  if (endpoints.data.some((item) => item.url === url)) {
    throw Error(
      "A webhook for this URL already exists. Keep it. Enter its existing signing secret and the server key directly in Cloudflare Worker Settings > Variables and Secrets, then verify checkout. No webhook was changed.",
    );
  }
  endpoint = await stripe.webhookEndpoints.create({
    url,
    description: "FedFam website orders and donations",
    api_version: "2026-12-16.endive",
    enabled_events: [
      "checkout.session.completed",
      "checkout.session.async_payment_succeeded",
      "checkout.session.expired",
      "checkout.session.async_payment_failed",
      "charge.refunded",
      "invoice.paid",
      "invoice.payment_failed",
      "customer.subscription.deleted",
    ],
  });
  if (!endpoint.secret)
    throw Error(
      "Stripe did not return the new webhook signing secret. Check the new endpoint in Stripe.",
    );
  const result = spawnSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", "secret", "bulk"],
    {
      input: JSON.stringify({
        STRIPE_SECRET_KEY: key,
        STRIPE_WEBHOOK_SECRET: endpoint.secret,
      }),
      encoding: "utf8",
      windowsHide: true,
      env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
    },
  );
  console.log(result.stdout);
  if (result.status !== 0) {
    // Do not print Stripe or process error objects: they may contain credentials.
    console.error(
      "Cloudflare could not save both secrets. The new Stripe webhook is " +
        endpoint.id +
        ". Open Stripe to retrieve its signing secret and enter both secrets in Cloudflare. No existing webhook was changed.",
    );
    process.exitCode = 1;
  } else
    console.log(
      "FedFam Stripe credentials configured. Test checkout and webhook delivery before announcing the store.",
    );
}
main().catch((error) => {
  console.error(
    error?.constructor === Error
      ? error.message
      : "Stripe setup failed. Check the account API-key permissions and Cloudflare sign-in, then try again. Credentials were not printed.",
  );
  process.exitCode = 1;
});
