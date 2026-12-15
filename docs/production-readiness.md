# FedFam production preparation

The approved editorial design and live Facebook Page feed are preserved.
This checkout is prepared for the next launch steps; it has not been deployed,
and the existing Wix website, email list, DNS, payments, and accounts are unchanged.

## Public material removed or replaced

- Removed the stakeholder badge, local-only footer wording, test consent language,
  simulated signup/donation success, and review-oriented page descriptions.
- Rewrote newsletter, membership, privacy, and accessibility pages for visitors.
  Accessibility wording describes features without claiming certification.
- Removed unverified prices, observed-stock claims, and pending-photo labels.
  Merchandise uses honest branded collection panels and links to the official
  shop when its URL is configured. No product photograph or live stock is invented.
- Removed research-process notes from resource descriptions and search tags.
- Preserved historical dates, archive labels, provider eligibility guidance,
  public-service independence, and availability cautions.
- Removed the non-profit designation from donation copy until its status is
  confirmed; no tax-deductibility claim is made.
- Staging stays out of search results. The production build sets canonical URLs,
  indexable public pages, sitemap, historical-route metadata, legacy redirects,
  a 404 page, and excludes the phone-frame review page.

## Current service state

| Feature     | Prepared behavior                                                                                                                               | Still needed                                                                                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Newsletter  | Real same-origin API request, or a link to a hosted signup form. Success requires an explicit server status; no simulated subscriptions remain. | Wix standalone subscribe form URL is the simplest first connection. Alternatively supply a real backend and test storage, confirmation, unsubscribe, and sending. |
| Donations   | Section retained. Controls disabled with honest unavailable text. Stripe checkout interface is prepared, with Stripe-only redirect validation.  | Intentionally deferred by the user. No Stripe server, webhook, credential, or live charge is configured.                                                          |
| Shop        | Two known collection entries, no unverified price/stock claims. Configured shop URL opens the real store.                                       | A verified store destination and an actual purchase/fulfilment workflow. Stripe payment links alone do not establish inventory or fulfilment.                     |
| Membership  | Public account page can link to the real sign-in service.                                                                                       | Existing account/login destination and a decision on keeping or migrating member records and protected content. No new authentication system has been built.      |
| Facebook    | Live official Page timeline, scrolling, refresh, direct Page/group links.                                                                       | Facebook controls availability and its own sign-in/cookie behavior.                                                                                               |
| Domain/mail | Production configuration and routing are prepared.                                                                                              | Registrar/DNS ownership, existing records, canonical hostname, and cutover.                                                                                       |

All features remain in scope. The production configuration gate requires
newsletter, shop, and membership connections. Stripe can explicitly remain
disabled as requested. Configuration validation is not proof that a provider
works: real end-to-end checks remain required.

## Verification

Run the current checks recorded in docs/qa-results.json:

    npm.cmd run lint
    npm.cmd run test
    npm.cmd run build
    npm.cmd run audit:public
    npm.cmd run test:e2e
    npm.cmd run check:production

The browser suite traverses all 18 primary routes and 24 historical routes,
checks public text, keyboard behavior, metadata, responsive layouts, and
automated accessibility. Provider contract tests cover confirmed subscription
statuses, consent, failures, disabled services, and checkout redirect validation.
No real email subscription or payment is created by these tests.

The dependency audit reported zero known production dependency vulnerabilities
during this preparation. Third-party resource currency and provider operation
are separate ongoing checks; historical offers have not been relabeled current.

## Launch blockers

1. Obtain the real newsletter subscribe form URL; test one authorized signup
   through confirmation, contact storage, sending, and unsubscribe.
2. Connect and test the official store and existing member sign-in service.
3. Confirm Wix billing line items before changing any subscription.
4. Confirm registrar access, copy DNS records, preserve mail authentication and
   mailbox delivery, and plan old Wix newsletter web-view redirects.
5. Review the now-public privacy wording against the actual selected providers,
   information retention, and organizational contact practices.
6. Build with production configuration, verify a hosted release without changing
   the live domain first, then schedule DNS cutover and keep a rollback copy.

The latest user instruction explicitly defers Stripe, so it is not presented
as a working payment feature or silently enabled by a production build.

Final automated results: build, lint and public artifact audit passed; 30 unit/contract/metadata tests and 30 browser scenarios passed. The asset build and stricter launch-readiness check are now separate; missing service URLs are documented action items. See DEPLOYMENT.md for current verification results.

Current GitHub/Cloudflare preparation supersedes the earlier release-gate behavior described above: see ../DEPLOYMENT.md. Production assets build with known public settings and unconnected services remain unavailable. The strict check:production command still reports unfinished services.
