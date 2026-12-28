# FedFam commerce and donations

## Secure Stripe connection

The authorized account is **acct_1S1Vs8RmjVQXoC9y**. The website requires a live
server API key; access to its dashboard alone is insufficient.

On the computer holding this checkout, open PowerShell and run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Matt\Documents\FedFam-Website\scripts\connect-stripe.ps1"
```

Paste the FedFam live server API key at the hidden prompt. Obtain it from the
account's Developers → API keys screen. The script:

1. Reads the key from standard input, with no file or command-line argument.
2. Verifies the exact account and that charges are enabled.
3. Creates a new webhook for
   https://fedfam-website.mmford3810.workers.dev/api/stripe/webhook.
4. Saves the API key and new signing secret as encrypted Worker secrets.
5. Prints only configuration status.

It preserves existing Stripe webhooks and the original Wix settings. If this
website's endpoint already exists, it stops so you can configure the existing
signing secret in Cloudflare rather than create duplicates.

Required API permissions cover the current account read, Checkout Sessions
read/write, products/prices, customers, payment intents, subscriptions, and
webhook endpoint creation. A suitably scoped restricted server key can be used
if Stripe allows every operation. API keys must stay out of chat and GitHub.

Alternatively, add the endpoint in Stripe Workbench/Webhooks manually. Use its
account API version matching the installed SDK (2026-12-16.endive), with:

```text
checkout.session.completed
checkout.session.async_payment_succeeded
checkout.session.expired
checkout.session.async_payment_failed
charge.refunded
invoice.paid
invoice.payment_failed
customer.subscription.deleted
```

Then enter STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET directly as encrypted
secrets in Cloudflare → fedfam-website → Settings → Variables and Secrets.

## Pin ordering

- Product: FedFam Custom Lapel Pin, SKU 36523641234523.
- Price: $12 USD, matching the existing website.
- Shipping: free domestic and international shipping, matching existing setup.
- Initial stock: 100, as requested. The dashboard changes the current count.
- The customer supplies quantity and receipt email on FedFam.
- Stripe requires an individual name and phone number and collects the delivery address alongside email.
- All four fulfillment details are saved with a verified paid order. Missing details block marking it fulfilled; a real payment is still recorded as paid so the customer is not encouraged to pay twice.
- The server calculates price and reserves stock atomically.
- An order starts as awaiting_payment. Only a verified Stripe payment marks it
  paid. A return-page visit alone cannot do that.
- Unpaid reservations expire after approximately 31 minutes. The five-minute
  reconciliation checks Stripe before returning inventory.
- Payment timeouts keep stock reserved until the Stripe outcome is verified.
- Every native pin order goes through Stripe Checkout.
- No new delivery time or return policy has been invented. Confirm the client's
  fulfillment, returns, and tax requirements before opening public orders.

The discontinued product and its image have been removed from the public site.
T-shirts link to https://www.teepublic.com/user/fedfam. TeePublic handles those
orders separately; they do not appear in the native pin order dashboard.

## Team dashboard

Open https://fedfam-website.mmford3810.workers.dev/admin/orders.

Use the team password supplied privately by the site owner. The requested
password has been installed as a salted server-side hash and is not committed.
Sign-in is rate limited and establishes an eight-hour HttpOnly, Secure,
SameSite=Strict session.

The dashboard lets the team:

- Search orders by reference, customer name, or email.
- Review payment status, contact details, delivery address, quantity, and amount.
- Mark a **paid pin order** fulfilled.
- Save tracking references and internal notes.
- Adjust available pin stock with a recorded reason.
- Cancel an unpaid Stripe checkout and release its reserved pins after Stripe
  confirms expiration. Paid orders cannot be cancelled this way.
- Open Stripe to manage payments, refunds, and recurring donations.
- Sign out and remove the browser session.

Stock means available for new orders; outstanding reservations are shown
separately. Set the available count after accounting for those reservations.
Refunds change the payment status but do not automatically restock physical
products. Recount and adjust available stock explicitly.

Sharing a tracking reference in this dashboard does not send a fulfillment
email. Stripe handles payment receipts. Fulfillment communication and physical
shipping remain FedFam's responsibility.

Customer information stays in D1 and authenticated API responses. It is not
stored in browser localStorage/sessionStorage or committed to GitHub. Keep
exports private, restrict staff access, and rotate the shared password before
handing administration to additional people.

Before handing over staff access, run this local hidden-prompt helper using Node 24 and your authorized Cloudflare login:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\rotate-admin-password.ps1"
```

It requires a new password of at least 16 characters, saves only a random salted hash as the Worker secret and revokes existing staff sessions. The helper was prepared/tested but NOT run against production during this update. Share the chosen password privately; never put it in a public build variable or chat.

## Customer-facing Stripe branding

Follow STRIPE-BRANDING.md for the account-level public name, receipt and statement settings. Per-session FedFam branding changes the checkout header only; it cannot replace required legal receipt information.

## Giving options

Stripe donations use the existing $5–$1,000 range and One time/Monthly/Yearly
frequencies. Amounts and recurring interval are validated on the server.
Recurring-payment events update the gift's current status; the dashboard is not
a full accounting ledger of every recurring invoice. Use Stripe for balances,
receipts, refunds, subscription changes, and payment history.

Verified existing public giving details:

- Venmo: @Fed_Fam, https://venmo.com/u/Fed_Fam
- Zelle recipient: FEDFAM INC
- Zelle email: info@fedfam.org

Zelle details were decoded from the existing public giving QR code, not inferred
from a masked screenshot. The unchanged source graphic is included for scanning.
Source: https://www.fedfam.org/donate and its original Wix-hosted payment graphic.

Venmo/Zelle gifts remain in those services and do not create native Stripe order
records. Confirm the recipient before sending money.

## Deployment and operational checks

See DEPLOYMENT.md. The Worker uses D1 for records, idempotent Stripe checkouts,
signed webhooks, and a five-minute expiration reconciliation.

Check the live catalog readiness, unauthenticated dashboard denial, a sandbox
checkout and webhook, and a paid-order record before announcing payment launch.
The local automated suite uses a real local D1 database and mocked Stripe calls;
it does not charge customers or prove live Stripe delivery.

The production dependency audit has no known vulnerabilities at this update.
Development-only Cheerio parsing dependencies still have nine npm advisories;
they are used by historical research/import tools and are not included in the
frontend or Worker runtime. Do not apply npm audit fix --force, which proposes
an incompatible Cheerio downgrade. Review upstream fixes separately.
