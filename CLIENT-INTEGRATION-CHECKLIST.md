# Client checklist: store, donations, and Wix newsletter

Current website: https://fedfam-website.mmford3810.workers.dev/
Repository: https://github.com/mmford3810-ui/FedFam-Website
Cloudflare Workers Builds deploys main to the existing fedfam-website service.
The Wix newsletter form is now connected. The Cloudflare staging site opens existing Wix store, donation, and member pages. See [WIX-INTEGRATION.md](WIX-INTEGRATION.md) for current status; the questions below remain a reference for the later domain/service migration.

## Store: gather from the client

- Their preferred storefront: keep Wix Stores or select another hosted provider.
- The real store URL and individual product URLs; an appropriate collaborator
  invitation if configuration help is needed.
- Confirmed product names, SKUs, variants, prices/currency, inventory, and photos.
  The existing site's mug and pin photos are now displayed; no prices or stock
  status have been inferred.
- Shipping destinations/rates, fulfillment owner, returns/refunds policy, support
  email, and who maintains taxes and order notifications.
- The payment/payout account owner and a plan to preserve orders/customer history.
- The member sign-in URL if member access is expected at launch.

Set VITE_SHOP_URL to the real HTTPS storefront URL in Cloudflare's build variables,
then rebuild. Existing product buttons will open that store. This website does
not maintain a shopping cart, inventory, orders, or fulfillment itself.

If retaining Wix commerce, configure a stable hosted URL or store subdomain before
moving the main website domain. Do not link to this website's own /shop route as
the external store: that creates a loop. A Stripe donation account alone does not
provide a complete merchandise storefront.

## Stripe donations: gather from the client

- A client-owned, verified Stripe account and a role-based collaborator invitation.
  The client enters banking and identity information directly into Stripe.
- Approved organization name, currency, branding, support email, statement
  descriptor, and receipt wording.
- One-time/monthly/yearly choices, preset/custom amounts, minimum/maximum, and
  required donor fields.
- Confirmation of charitable-status/tax-deductibility wording before publishing it.
- Owners for refunds, recurring-donation cancellation, finance, and donor support.
- Existing public Payment Links or product/price IDs, if already configured.

Do not request passwords, two-factor codes, bank details, or private API keys in
email/chat/GitHub. Use account invitations and enter private keys directly into
the backend's secret settings.

Implementation choices:

1. Hosted Stripe Payment Links are the simplest approach for a small set of
   donation choices. The current form needs a follow-up UI change to use these
   links. Confirm supported custom-amount/recurring combinations before promising
   exactly the same options as the current form.
2. To retain the current amount/frequency form, build a server endpoint such as
   /api/donations that validates selections, creates a Stripe Checkout Session,
   and returns JSON containing url: the Stripe-hosted checkout URL. Keep Stripe
   secret keys and the webhook signing secret in Cloudflare Worker secrets,
   never VITE_ variables. The static frontend alone cannot create these sessions.

Verify signed webhooks, payment status, duplicate-event handling, receipts,
refunds, and recurring cancellation. A visit to a success page is not proof of
payment. Test successful, declined, and cancelled checkouts in test mode first.

Only after the backend works set VITE_DONATION_ENDPOINT=/api/donations and
VITE_DONATIONS_ENABLED=true in build variables and rebuild. For a separate backend
origin, first review the app's API URL validation and CSP. Leave donations disabled
until the chosen integration is complete.

References: [Checkout](https://docs.stripe.com/payments/checkout),
[webhooks](https://docs.stripe.com/webhooks),
[API keys](https://docs.stripe.com/keys),
[team access](https://support.stripe.com/questions/invite-team-members-or-developers-to-access-your-stripe-account).

## Wix newsletter: recommended connection

Keep the existing Wix contacts and Email Marketing account, and link this site to
a Wix-hosted newsletter subscription form. This keeps sending, unsubscribe
handling, and subscribers in Wix without a database on Cloudflare or an immediate
subscriber migration. Retaining Wix Email Marketing may still incur Wix fees.

Request:

- Appropriate Wix collaborator access, or the actual public standalone form URL.
- Existing subscriber list/label/segment, approved consent text, sender/reply-to,
  confirmation message, and a test email recipient.
- Whether double opt-in is required.
- Actual active subscriber count, send frequency, current email plan and allowance.
  The reported one million figure was a monthly outbound allowance, not a verified
  subscriber count.
- Who manages email-domain authentication; preserve mail DNS during domain cutover.

Steps:

1. In the existing Wix dashboard, open Forms & Submissions > Create Form >
   Standalone form.
2. Add an Email contact field and the dedicated Subscribe to mailing list
   field/checkbox. Use approved explicit consent, unchecked initially. A generic
   Email field alone does not establish marketing subscription consent.
3. Configure double opt-in if chosen and the confirmation message. Save.
4. Choose Preview > Share > Copy. Test the hosted URL signed out.
5. Open Cloudflare > Workers & Pages > fedfam-website > Git-connected Build
   settings > Variables and secrets (labels may vary).
6. Add the public production build variable VITE_NEWSLETTER_SIGNUP_URL with that
   actual HTTPS Share URL. Leave VITE_NEWSLETTER_ENDPOINT empty/unset: an endpoint
   takes precedence over the hosted-form button.
7. Rebuild/deploy main. Vite embeds variables at build time; changing only runtime
   variables cannot update an existing frontend bundle.
8. Check the newsletter page and footer. Both should show Subscribe to the
   newsletter, opening the Wix form.
9. Subscribe a new test address and verify the correct list and subscription
   consent. With double opt-in, confirm the email before expecting Subscribed.
   Check an existing subscriber and the campaign unsubscribe flow too.

Use a stable Wix-hosted Share URL that stays available after moving the domain.
Do not use https://www.fedfam.org/newsletter-sign-up as the external destination:
after cutover that path belongs to the new website and can create a loop.

An inline form that submits directly to Wix needs a separate backend integration
with authorized Wix APIs and proper subscription-consent handling. Private Wix
authorization belongs in backend secrets. Creating a Contact alone is insufficient.

References: [standalone form and Share link](https://support.wix.com/en/article/wix-forms-adding-and-setting-up-a-standalone-form),
[subscription fields](https://support.wix.com/en/article/wix-forms-managing-your-standalone-form-fields-8349888),
[double opt-in](https://support.wix.com/en/article/wix-forms-enabling-double-opt-in-for-subscribers).

## Before domain cutover

Keep Wix and existing DNS in place until retained commerce, newsletter, and member
services are tested. Confirm which Wix subscriptions must remain before downgrading.
Back up contacts, consent, orders, and content. Preserve existing mail DNS records.
Ask the organization to confirm existing image licenses cover the replacement
website; provenance is in docs/image-sources.md.
