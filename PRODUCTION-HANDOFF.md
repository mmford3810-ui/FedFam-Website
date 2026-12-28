# FedFam website handoff

Working website: https://fedfam-website.mmford3810.workers.dev/
Repository: https://github.com/mmford3810-ui/FedFam-Website

## Finishing changes

- New pin checkouts require an individual name and phone number, and collect the
  delivery address alongside email in Stripe. Verified paid orders save all four
  details in the private order dashboard.
- Fulfillment is blocked when contact/delivery details are incomplete. A verified
  payment still stays paid; the customer is directed to contact FedFam, not pay again.
- Every new pin and donation checkout uses the FedFam header/logo and existing
  navy/cream brand colors. Account-level receipt/legal/statement details remain
  controlled by Stripe: follow STRIPE-BRANDING.md.
- Removed the Wix-processing explanation, repeated signup notices and other
  unnecessary contact/Facebook/store/podcast explanation. Footer privacy and
  recurring-payment terms remain.
- Fixed stale checkout-confirmation state, long/Unicode order searches, fractional
  offsets, fulfillment status races, unknown API roots and successful soft-404s.
- Existing theme, imagery, $12 pin, free shipping, TeePublic, giving options,
  newsletter integration, original Wix services and DNS are preserved.

## Validation

- 65 unit/integration tests passed, including actual local D1 behavior and signed
  Stripe webhook fixtures. The password-rotation hash round-trips with the server.
- 41 browser scenarios validated: 39 passed in the full run; two full-site WCAG
  scans exceeded the original 30-second harness budget, then both passed with a
  scoped 90-second budget. No accessibility violation was reported in those scans.
- Responsive route checks cover 375, 390, 768, 1024, 1440 and 1920px.
- All 44 generated routes plus four unknown page/asset/API cases passed through
  the actual local Worker. CSP, nosniff and frame headers were present.
- Typecheck/lint, production build, public-copy/metadata/artifact audits and Worker
  deployment dry-run passed. No runtime dependency advisories were reported.
- Nine development-only research/import dependency advisories remain (8 high,
  1 moderate through Cheerio/parsers). Those tools are not in shipped frontend/
  Worker runtime. Review upstream fixes; do not force a breaking downgrade.
- Credential pattern scan covers working text/reachable Git history. It is not a
  guarantee about binaries or credentials stored in external dashboards.
- Live read-only checks: catalog ready with $12/free shipping, newsletter redirect
  to the existing Wix form, main pages return 200, anonymous private-order API 401.

The automated Stripe suite uses synthetic data/provider calls. No card was charged,
refund issued, subscription created, confirmation email sent or live customer order
edited during this review. Actual payment/receipt/webhook acceptance is still an
owner check; code tests are not a successful real transaction.

## Owner acceptance before public handover

1. Complete STRIPE-BRANDING.md. Verify the public business name, receipt preview,
   legal identity and statement descriptor show the correct organization.
2. Rotate the shared order-dashboard password before client staff use:
```powershell
Set-Location "C:\Users\Matt\Documents\FedFam-Website"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\rotate-admin-password.ps1"
```
   Use a unique password of at least 16 characters and share it privately.
   This helper was prepared/tested, not run against production in this update.
   It changes the Worker hash and signs out existing dashboard sessions.
3. Confirm the client's approved shipping/processing time, returns/refunds and
   applicable tax treatment. No new policy or delivery-time promise was invented.
4. Run an authorized Stripe sandbox payment, webhook and receipt/fulfillment check
   with approved test configuration; never enter test cards on live checkout.
   Confirm one actual paid-order receipt when the owner authorizes that test.
5. Verify newsletter confirmation, unsubscribe and campaign sending under the
   client's existing Wix email setup. No new subscriber was created in this review.
6. Assign fulfillment/support staff and confirm stock and operational ownership.

## Before moving fedfam.org

Member access is intentionally Coming soon, with no legacy sign-in redirect.
A future member service is separate development and is not a domain-cutover blocker.
Update the canonical origins/webhook in a separately authorized cutover, preserve
email DNS/CRM and confirm backup/rollback access. This finishing update does NOT
move DNS, cancel Wix or claim that membership migration is complete.

The mobile app remains paused after Phase 2. Its Phase 3 work and account setup
are separate from this website. Its website-baseline isolation check must be
reviewed against this intentional website update when app work resumes.

Member/newsletter finishing update: member access is Coming soon; newsletter frame height is 400px on desktop and 460px on mobile, measured against the existing embedded form.
