# FedFam website

Approved React/TypeScript website, maintained independently at
C:\Users\Matt\Documents\fedfam-redesign.

The public design has been approved. Production copy and release preparation are
in place; hosting, newsletter, shop, and member connections remain to be verified.
Stripe is explicitly deferred. Nothing has been deployed to the public domain.

## Run and check

Use Node.js 24.24.0 LTS, pinned in .node-version for Cloudflare Pages.
On Windows use npm.cmd if PowerShell blocks npm.ps1.

    npm ci
    npm run dev
    npm run lint
    npm run test
    npm run build
    npm run audit:public
    npm run test:e2e

The default development port is 5174. The current review session uses 5175 because
an older preview occupies 5174. Staging builds stay out of search indexes.
No unconnected feature reports a successful signup, payment, order, or login.

## Prepare release

Follow [DEPLOYMENT.md](DEPLOYMENT.md) for the authoritative GitHub and Cloudflare Pages setup.

Copy .env.production.example to a private environment file or configure those
values in the host dashboard. Never put secret credentials in VITE_ variables.

    npm run check:production
    npm run build:production

The production asset build can run with missing service URLs; their current unavailable states remain. The stricter check:production command reports newsletter, shop and membership as launch action items. Stripe stays disabled. Setting URLs does not replace end-to-end provider verification.

Publish dist only. Production output has canonical URLs, sitemap, historical
routes, legacy redirects, a 404 page, and excludes the mobile review wrapper.
The standalone client review server deliberately sends noindex headers and is
not a production web server. Older client ZIPs are historical review copies.

See [production audit](docs/production-readiness.md),
[hosting and email recommendation](docs/hosting-and-email-plan.md),
[deployment guide](docs/deployment-guide.md),
[launch checklist](docs/production-launch-checklist.md), and
[service contracts](docs/service-contracts.md).
