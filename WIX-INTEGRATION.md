# Wix services with the Cloudflare website

## What is connected now

The current Cloudflare site is https://fedfam-website.mmford3810.workers.dev/.
The original Wix website at https://www.fedfam.org/ remains the production website.

- Newsletter buttons open the new Wix-hosted form:
  https://jasoncoleman1241.wixforms.com/f/7539514722626831425
- Form name in the existing Wix account: FedFam Newsletter - Website Signup.
- The form requires Email and a dedicated Subscribe consent field. Consent is
  unchecked initially; double opt-in is enabled. Its heading precedes the fields.
- The website's existing consent wording is used. Confirmation text tells the
  visitor to confirm their email before expecting an active subscription.
- One user-authorized test submission was accepted. The contact appeared in Wix
  CRM as SUBSCRIPTION PENDING. Email confirmation is a separate remaining step;
  no bulk newsletter campaign was sent.
- Wix now shows one new standalone form alongside the eight original Old Forms.
  No original form, website page, payment setting, plan, or domain was edited.

Public destinations are recorded in src/content/wix-services.json. They contain
no credentials. No Wix API key or new Cloudflare subscriber database is required.

## Existing services during review

On a separate staging hostname, including the current workers.dev address:

| New website action | Existing Wix destination |
| --- | --- |
| Shop | https://www.fedfam.org/shop |
| Mug | https://www.fedfam.org/product-page/fedfam-wraparound-mugs-11-oz-white |
| Lapel pin | https://www.fedfam.org/product-page/fedfam-custom-lapel-pin |
| Donate | https://www.fedfam.org/donate |
| Member sign in | https://www.fedfam.org/dashboard |

These open in a new tab. Amounts and donation frequency are selected on the
existing Wix donation page. Payment/order processing and existing recurring
donations continue to belong to the original Wix service. No Stripe replacement
or payment migration was performed.

The existing member destination displays its real login screen. A successful
member login and a paid order/donation have not been tested. Never describe a
working outbound link as proof of payment processing.

The original-site shortcuts are disabled in production builds and when the
frontend runs on fedfam.org or www.fedfam.org. This prevents links that lead back
to the replacement itself after domain cutover. The standalone newsletter form
uses its own wixforms.com hostname and remains configured in production.

## Can the Wix website plan be removed?

For CRM and newsletter only, the website can be hosted on Cloudflare while
contacts and a separately billed Wix Email Marketing subscription remain in Wix,
subject to the form/features allowance on the retained account.
The existing Wix account/site project must remain to hold that business data;
do not delete the project.

Wix Email Marketing plans and website plans are separate subscriptions.
However, retaining Wix checkout and payment-related business features still
requires an appropriate paid Wix plan. Hosting the frontend elsewhere does not
remove that requirement or automatically reduce the Wix bill.

There is also a forms limit: Wix documents four forms without an upgrade. This
account now has nine forms, including the eight preserved originals. Verify
which forms remain active under any proposed downgrade before changing the plan.
Removing the paid website plan is not a verified cost-saving option for the
current complete configuration.

Sources:
- [Wix Email Marketing plans](https://support.wix.com/en/article/email-marketing-upgrading-your-email-marketing-plan)
- [Separate subscription cancellation](https://support.wix.com/en/article/email-marketing-refund-policy-for-email-marketing-plans)
- [Wix Headless migration](https://dev.wix.com/docs/go-headless/self-managed-headless/get-started/migrate-from-an-existing-wix-site/about-wix-site-migration-to-a-headless-project)
- [Wix accepting payments](https://support.wix.com/en/article/accepting-payments-an-overview)
- [Wix Forms plan limits](https://support.wix.com/en/article/wix-forms-upgrading-wix-forms)

Do not initiate migration or cancel a plan as part of a preview update.

## Before switching fedfam.org

1. The owner must decide which paid Wix business services to retain. Confirm
   checkout, donation processing, existing recurring donations, member access,
   and actual plan charges. Current collaborator access does not expose payment,
   domain, business-email, or headless settings.
2. Establish independent service addresses for Wix checkout, donations, and
   accounts. A typical plan uses a Wix-hosted service subdomain such as
   services.fedfam.org. Every connected domain currently redirects to the Wix
   site's primary domain, so merely adding a second domain will not produce an
   independent storefront. Follow Wix's supported Headless/service migration
   workflow with owner access when ready.
3. Preserve the full DNS configuration, including mail MX/SPF/DKIM/DMARC. The
   verified Wix marketing authentication records are in the private local audit,
   docs/research/wix-launch-audit-2026-12-17.md.
4. Preserve old /so/... campaign web-view links and links already sent in email.
   Wix documents that changing/disconnecting the original domain can break
   existing campaign URLs. Verify specific redirects before cutover.
5. Set real public production build values:
   - VITE_DEPLOY_ENV=production
   - VITE_PUBLIC_ORIGIN=https://www.fedfam.org
   - VITE_SHOP_URL=<independent real Wix storefront>
   - VITE_DONATION_URL=<independent real Wix donation service>
   - VITE_MEMBER_LOGIN_URL=<independent real member sign-in service>
   - VITE_DONATIONS_ENABLED=false when using hosted Wix donations
   - Leave VITE_NEWSLETTER_ENDPOINT unset for the hosted signup button.
   VITE_NEWSLETTER_SIGNUP_URL can be unset to use the verified form in source.
6. Run npm run check:production, then the production build. Verify subscriber
   confirmation/unsubscribe, existing subscribers, checkout, receipts, recurring
   donations, and member login. The build alone cannot verify these services.
7. Coordinate the Wix primary-domain change and Cloudflare custom-domain switch.
   These change existing production settings and are outside this update's
   instruction to preserve the original website.
8. Recheck email authentication, HTTPS, canonical URLs, indexing, legacy campaign
   links, and rollback before downgrading any Wix subscription.

## Optional future API integration

For inline signup, product/catalog APIs, or integrated member sessions, owner
access is needed to configure an authorized Wix Headless client and appropriate
redirect domains. Do not create a separate Wix account or duplicate the CRM.

Private API keys must never appear in VITE_ variables or GitHub. The current
hosted-link approach avoids storing private authorization in the frontend.
