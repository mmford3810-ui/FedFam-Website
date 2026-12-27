# FedFam website

Approved FedFam design, maintained in `C:\Users\Matt\Documents\FedFam-Website`.
The unrelated dropshipping project is separate.

React + TypeScript + Vite frontend, deployed as Cloudflare Worker `fedfam-website`
with static assets and a D1 order database. Native pin orders and donations use
Stripe Checkout. Newsletter contacts and campaigns remain in Wix.

- Website: https://fedfam-website.mmford3810.workers.dev/
- Shop: /shop
- Donations: /donate
- Newsletter: /newsletter-sign-up
- Private team dashboard: /admin/orders
- GitHub: https://github.com/mmford3810-ui/FedFam-Website

## Local checks

Use Node.js 24 LTS and npm. On Windows use `npm.cmd` if PowerShell blocks npm.ps1.

```powershell
npm.cmd ci --include=dev
npm.cmd run dev
npm.cmd run lint
npm.cmd run test
npm.cmd run build
npm.cmd run test:e2e
```

npm run build produces production assets by default. Use npm run build:staging
for an explicitly unindexed review build; set TEST_STAGING=true when running its
browser tests.

Vite development runs at http://127.0.0.1:5174. Native API routes require the
Worker: after building, run `npm.cmd run dev:worker` and open its printed URL.
Copy .dev.vars.example to the ignored .dev.vars for local sandbox credentials.
Initialize the local database with
`npm.cmd exec wrangler -- d1 migrations apply fedfam-orders --local`.
Use a separate Stripe sandbox for payment tests.

See [DEPLOYMENT.md](DEPLOYMENT.md) for exact deployment instructions,
[COMMERCE-OPERATIONS.md](COMMERCE-OPERATIONS.md) for order handling and Stripe setup,
and [WIX-INTEGRATION.md](WIX-INTEGRATION.md) for the embedded newsletter.
