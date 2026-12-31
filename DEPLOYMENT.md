# Deploy FedFam through GitHub and Cloudflare Workers

## Existing production service

Use the existing service **fedfam-website**, account
`19dc9201ae7e2b1eee41c13cfa334494`.

- Public URL: https://fedfam-website.mmford3810.workers.dev/
- Repository: https://github.com/mmford3810-ui/FedFam-Website
- Production branch: main
- Root directory: repository root, containing package.json and wrangler.jsonc
- Node: 24 LTS (.node-version)
- Build command: `npm run build:production`
- Deploy command: `npx wrangler deploy`
- Static output: `dist`
- Worker entry: `worker/index.ts`

Cloudflare normally installs dependencies automatically. If that is disabled,
use `npm ci --include=dev && npm run build:production` as the build command.

The repository now contains a backend. **Uploading dist alone to Pages will not
provide checkout, the private dashboard, inventory, or the newsletter form route.**
Keep the existing Worker rather than creating a separate Pages deployment.

## Architecture

| Item | Setting |
| --- | --- |
| Frontend | React 19, TypeScript 6, Vite 8, React Router 7 |
| Design | Existing Tailwind/custom editorial CSS, locally hosted fonts |
| Payment integration | Official Stripe Node SDK, using fetch on Workers |
| Static website | dist, served by Workers Static Assets |
| Backend | worker/index.ts; same-origin /api/* routes |
| Database | D1 fedfam-orders, bound as DB |
| Database ID | 9f09912f-3d9b-44b0-b08d-bc41cba4487e |
| Migrations | migrations/*.sql |
| Expired checkout reconciliation | Scheduled Worker, every five minutes |
| Newsletter | Existing Wix form embedded inside /newsletter-sign-up |
| T-shirt fulfillment | TeePublic, separate checkout and fulfillment |

The Workers/D1 free tiers can support this implementation within their usage
limits. Monitor usage in Cloudflare; no paid plan is required by this code.
Stripe processing and any Wix email subscription are separate services and fees.

Official references: [Worker static assets](https://developers.cloudflare.com/workers/static-assets/binding/),
[Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/),
[D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/),
[Stripe Checkout](https://docs.stripe.com/api/checkout/sessions/create).

## Public build settings

Set these in Cloudflare's build environment:

```text
VITE_DEPLOY_ENV=production
VITE_PUBLIC_ORIGIN=https://fedfam-website.mmford3810.workers.dev
```

Member access is intentionally Coming soon. No legacy member URL is used, and
VITE_MEMBER_LOGIN_URL is not required. A future member service is separate work.

Remove obsolete build settings VITE_NEWSLETTER_SIGNUP_URL, VITE_SHOP_URL,
VITE_DONATION_URL, VITE_NEWSLETTER_ENDPOINT, VITE_DONATION_ENDPOINT, and
VITE_DONATIONS_ENABLED. Commerce readiness now comes from the Worker.

Every VITE_ value is public. Never put credentials or the admin password there.

## Worker settings and secrets

wrangler.jsonc contains these non-secret runtime values:

```text
SITE_ORIGIN=https://fedfam-website.mmford3810.workers.dev
EXPECTED_STRIPE_ACCOUNT=acct_1S1Vs8RmjVQXoC9y
```

In Cloudflare, select Workers & Pages → fedfam-website → Settings →
Variables and Secrets. The following must be encrypted secrets:

| Name | Value |
| --- | --- |
| STRIPE_SECRET_KEY | Live server API key for the specified FedFam account |
| STRIPE_WEBHOOK_SECRET | Signing secret of this new website's Stripe webhook |
| ADMIN_PASSWORD_HASH | Salted PBKDF2 password hash; never the plaintext password |
| WIX_NEWSLETTER_FORM_URL | Existing verified FedFam Wix standalone form URL |

The admin hash and Wix URL have been configured during this update.
The Stripe setup script verifies the account and configures both Stripe secrets.
A dashboard collaborator link does not itself supply a server API key.

See [COMMERCE-OPERATIONS.md](COMMERCE-OPERATIONS.md) to complete Stripe setup.
Until both Stripe secrets exist, the public payment buttons stay disabled.
The API also verifies account identity and charges_enabled before creating a
checkout, and Stripe signatures before processing payment notifications.

Secrets belong in Worker runtime settings, not GitHub files or public build
variables. Real .env files, .dev.vars, exports, database files, and caches are
excluded by .gitignore.

## First-time setup or recovery

These commands run from the FedFam checkout in PowerShell:

```powershell
Set-Location "C:\Users\Matt\Documents\FedFam-Website"
npm.cmd ci --include=dev
npm.cmd exec wrangler -- login
npm.cmd run db:migrate
npm.cmd run build:production
npm.cmd exec wrangler -- deploy --dry-run
```

The existing D1 database has already been created. **Do not create another
database or replace the committed database ID.** Migrations apply only new SQL
files; their initial insert uses INSERT OR IGNORE, preserving current stock.
Back up D1 before future data-changing migrations.

If the current device cannot open a browser, Wrangler supports
`login --device --browser=false`.
Use your own Cloudflare account access; never share tokens in chat.

## Publish an approved change

1. Run `npm.cmd run lint`, `npm.cmd run test`, `npm.cmd run build`, and
   `npm.cmd run test:e2e`.
2. Run `npm.cmd run scan:secrets`.
3. Run `npm.cmd run build:production` and
   `npm.cmd exec wrangler -- deploy --dry-run`.
4. Review `git status` and the diff. Commit source, the lockfile, migrations,
   configuration, and documentation. Exclude secrets, exports, and test output.
5. Push main to the existing GitHub repository. Its connected Cloudflare build
   should run the build and deploy commands above.
6. For a manual deployment of the reviewed checkout, run
   `npm.cmd run db:migrate`, then `npm.cmd run deploy`.
7. Check the Cloudflare deployment report. The service name must remain
   fedfam-website so the existing public URL stays active.

GitHub access and Cloudflare build permissions are separate. The build identity
needs Worker script deployment access and access to the existing D1 binding.
If a build still runs an old assets-only deploy command such as
`wrangler deploy --assets dist`, replace it with `npx wrangler deploy` so it
uses wrangler.jsonc and includes the API backend.

## Verify the live deployment

- Open /shop and /donate on mobile and desktop.
- Open /api/catalog: price_cents must be 1200; initial stock was 100.
  checkoutReady must be true only after Stripe secrets are configured.
- Open /newsletter-sign-up: the FedFam page must show the existing Wix form.
  Confirm consent, confirmation email, and unsubscribe with an authorized test.
- Open /admin/orders: unauthenticated visitors must see only sign-in.
- Request /api/admin/orders without a session: it must return 401.
- Verify an authorized sandbox payment and webhook before announcing live
  payments. Never use test card numbers against a live Stripe account.
- A live checkout can be opened and abandoned without charging a card.
- Confirm the order dashboard receives a real paid order before fulfillment.
- Verify TeePublic opens the exact FedFam storefront.
- Monitor Stripe webhook delivery failures and Cloudflare Worker errors.

Checkout-return and admin pages are excluded from the sitemap and search
indexing. API responses are private/no-store; no card details are stored.

## Routing and handoff checks

All 44 routes have generated HTML. Static Assets uses 404-page handling and drop-trailing-slash canonical URLs; unknown pages/assets now return HTTP 404 rather than a successful homepage response. API roots and unknown API routes return JSON 404. Existing legacy redirects remain intact.

See PRODUCTION-HANDOFF.md and STRIPE-BRANDING.md for owner acceptance steps. No new migration or inventory reset is required for this finishing update.

## Domain cutover is separate

This update does not change fedfam.org DNS, the original Wix website, account
prefixes, subscription plans, existing payment links, or email settings.
Before moving the domain, resolve member sign-in, confirm client order policies,
and preserve Wix CRM/Email Marketing, sender authentication, MX, SPF, DKIM, and
DMARC records. Update SITE_ORIGIN and VITE_PUBLIC_ORIGIN together and configure
a webhook for the new canonical origin.

Review the D1 backup/restore controls and Cloudflare version rollback before
cutover. Rolling back code does not undo database changes or Stripe payments.


## Security handover

See [SECURITY-REVIEW.md](SECURITY-REVIEW.md) for the December 30 security changes,
remaining development-tool advisories, private admin password rotation, MFA/Access
recommendations, and backup/retention actions. Never put server credentials in VITE_
variables. Recheck npm audit --omit=dev and npm run scan:secrets before releases.
