# Service connections

## Preferred newsletter connection

Set VITE_NEWSLETTER_SIGNUP_URL to a verified Wix standalone subscribe form URL.
Do not point it at this website's /newsletter-sign-up route. The provider hosts
the form, stores subscribers, confirms subscriptions, and sends campaigns.

## Optional native newsletter API

The frontend can POST JSON to a configured same-origin VITE_NEWSLETTER_ENDPOINT
such as /api/newsletter:

    { "email": "address", "consent": true, "consentVersion": "newsletter-v1" }

The server must validate input and consent, apply abuse controls and rate limits,
keep provider credentials private, honor suppression records, and persist the
actual subscription request before confirming status. It must not log full email
addresses unnecessarily. Confirmation/unsubscribe behavior belongs to the real
provider integration.

Return a successful JSON response only after provider acceptance:

    { "status": "pending" }

or, only when the subscription is actually active:

    { "status": "subscribed" }

Unknown statuses, HTTP failures, and network failures do not produce a success
message. For a new opt-in, pending confirmation is generally the appropriate
state. There is no newsletter API implementation in this static frontend.

## Stripe, intentionally deferred

Leave VITE_DONATIONS_ENABLED=false until a real server and Stripe account are
connected. The future same-origin VITE_DONATION_ENDPOINT receives amount,
frequency, and an idempotencyKey, and returns a real Stripe checkout session URL.

The backend must validate allowed amounts/frequencies, use Stripe's private API
credentials, validate return destinations, create the correct one-time or
recurring price/session, implement idempotency and signed webhook handling, and
reconcile payment state. Never treat the browser's return page as proof of
payment. Test mode and production accounts must be handled deliberately.
No donation backend or Stripe key is supplied here.

## Store and membership

VITE_SHOP_URL and VITE_MEMBER_LOGIN_URL must point to verified live services.
They may use an existing provider; those services remain responsible for
inventory/prices, orders, shipping, refunds, account access, password recovery,
sessions, and protected content. The public site does not replace those systems.
