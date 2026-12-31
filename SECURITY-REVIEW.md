# FedFam website security review

Review date: December 30, 2026. Applies to the FedFam website repository and its
Cloudflare Worker/static assets/D1 architecture. The separate mobile app is outside
this review. This is a source, dependency, configuration and regression review,
not an independent penetration test or a guarantee that every vulnerability is absent.

## Changes in this release

- Worker-generated API responses now receive no-store/private caching, no-referrer,
  nosniff, clickjacking protection, a restrictive content security policy, disabled
  camera/microphone/geolocation permissions, and HSTS on HTTPS. This also covers
  errors and the approved newsletter redirect. Cloudflare static asset headers do
  not automatically cover Worker responses.
- Static pages receive HSTS without includeSubDomains/preload. Admin and checkout
  pages explicitly disable caching and referrer transmission; narrower rules detach
  earlier header values before setting their replacements. The existing CSP remains
  compatible with Facebook and the Wix newsletter form and upgrades insecure content.
- Checkout throttling and JSON/input validation occur before contacting Stripe.
  Checkout retry keys are now bound to the original receipt email as well as the
  server-priced purchase details. New reservations save that email immediately.
  No schema migration, stock reset, price change, payment-method change or theme
  change is required. An older pending checkout with no stored email must be opened
  through its existing Stripe link or restarted with a fresh request key.
- Private administration rejects explicit foreign origins and cross-site browser
  fetches. Existing same-origin checks on mutations, session expiry, secure cookies
  and login throttling remain in place.
- JSON mutations require an actual application/json media type. Newsletter redirect
  validation rejects URL credentials and nonstandard ports in addition to its HTTPS,
  Wix host and form-path allowlist.
- Community Facebook links use HTTPS directly. Historical third-party archive
  destinations have not been guessed or replaced.
- A compatible ws patch is pinned through npm overrides for local Cloudflare tooling.
  The lockfile is updated; no forced dependency downgrade is used.
- The credential scanner checks Git-visible text, deployable dist output, and optional
  reachable Git history. Findings show paths/rule names, never matched values. Ignored
  local files and real credential files are not opened; tracked credential filenames
  are flagged for review. Existing .gitignore exclusions cover environment files,
  keys, credentials, exports, backups, databases, caches and build/QA output.

Cloudflare header behavior: https://developers.cloudflare.com/workers/static-assets/headers/

## Existing safeguards reviewed

Stripe webhooks use the Stripe SDK's signature verification and reject the wrong
account or mode. Order amounts and inventory are controlled by the server. D1 uses
bound query parameters. Public order confirmation excludes name, email, phone and
address. Payment card details are handled by Stripe rather than stored in D1.
Admin cookies are HttpOnly, Secure and SameSite=Strict on HTTPS, with expiry and
logout support. Streamed request bodies have size and encoding bounds. API errors
return generic messages without dumping provider errors or customer data.

## Validation and dependency limits

Production build/typecheck, lint, unit/integration tests, browser regression tests,
credential scan, runtime dependency audit and deployed read-only checks are required
for this release. Results: 72 unit/integration tests and 43 browser scenarios passed;
production build, typecheck, lint and Cloudflare Worker deployment dry-run passed.
The credential-pattern scan found no matches across 175 working/public text files
and 204 reachable historical text blobs, with no oversized text files skipped.
Commerce tests use isolated local D1 and synthetic Stripe sessions
and webhook fixtures; they do not charge customers or modify live orders.

The December 30 npm audit of production dependencies reports zero known advisories.
The full development audit reports nine affected packages (eight high, one moderate),
all through Cheerio and its parsers/selectors used only by the legacy research and
archive-import scripts. Those scripts are not used by the production build or deployed
frontend/Worker. Do not run them against untrusted content pending compatible upstream
fixes. Recheck upstream releases before running another import; npm's suggested forced
major downgrade is not an acceptable automatic fix. These advisories remain open.

The pattern scan cannot identify every possible secret format, inspect binaries or
archives, or audit credentials in external account dashboards. Real environment files,
production passwords and provider secret values were not read during this review.
No real payment or newsletter subscription is created by the automated checks.

## Owner actions before public handover

1. Replace any original/shared order-dashboard password with a unique password of
   at least 16 characters, stored in a password manager. Do not paste it in chat or
   commit it. The existing helper prompts privately, changes the Worker secret and
   signs out existing dashboard sessions:

   powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\rotate-admin-password.ps1"

   Run this from the website folder. Password rotation was not performed by this
   review because the owner must choose and retain the private credential.

2. Enable MFA for every administrator of GitHub, Cloudflare, Stripe and Wix, remove
   unneeded collaborators, and keep recovery codes in the organization's password
   manager. Account permissions and MFA settings were not independently verified.
3. Add Cloudflare Access as an additional identity/MFA gate for /admin/orders and
   /api/admin/* when the organization has selected its staff identities. Cover all
   hostnames that serve the app so an alternate hostname cannot bypass the gate.
   Keep /api/stripe/webhook, checkout, donation and newsletter routes outside the
   staff-only policy. Test staff login after applying the policy.
4. Confirm D1 backup/restore access, decide who can export customer details, approve
   retention/deletion rules, and assign an owner for Worker and Stripe webhook alerts.
   Never commit D1 exports or customer CSVs. Review restore/rollback procedures before
   moving the domain; a code rollback does not undo payments or database changes.
5. Complete the receipt/branding and authorized payment acceptance checks in
   STRIPE-BRANDING.md and PRODUCTION-HANDOFF.md. Verify newsletter confirmation and
   unsubscribe under the existing Wix service. DNS, Wix plans, domain registration
   and existing email records are separate cutover actions.

Before changing from workers.dev to the final domain, update SITE_ORIGIN and
VITE_PUBLIC_ORIGIN together, register the correct Stripe webhook URL, verify HTTPS
and all route/header behavior, and preserve the organization's email DNS records.
