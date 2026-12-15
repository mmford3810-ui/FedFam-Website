# FedFam hosting and newsletter recommendation

## Recommended first move

Host the approved React website on Cloudflare Pages and initially retain Wix
Email Marketing if the reported $49.99/month covers the one-million-send plan.
Keep the current mailing list in Wix until signup, unsubscribes, and billing are
verified. This reduces migration work and avoids introducing a second contact
database solely to host a static website.

The user clarified that the list is probably a few tens of thousands of active
subscribers; one million refers to the monthly outbound allowance, not contacts.
Exact active count, sending frequency, and separate website/email invoices are
still needed to calculate actual savings.

Website hosting, newsletter contact storage, bulk sending, domain registration,
and the info@fedfam.org mailbox are separate services. They do not need the same
provider. Hosting a website does not by itself provide a newsletter editor,
subscriber database, unsubscribe processing, or an email inbox.

## Hosting comparison

| Option           | Published entry cost                                                                   | Fit for FedFam                                                                                                                            |
| ---------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Cloudflare Pages | $0 for static hosting within the free offering; static requests are free and unlimited | Recommended for this site. Custom domain, SSL, static assets, and generated routing. Optional APIs have separate Workers limits/costs.    |
| Netlify          | Free plan; Personal $9/month; usage credits apply                                      | Good alternative with straightforward deployments. Watch credit limits during newsletter-driven traffic bursts.                           |
| AWS Amplify      | Basic $0/month with quotas; Pro $20/month plus optional overages                       | Viable if AWS is already managed, but it still needs a separate newsletter solution. No EC2 server is necessary for this static frontend. |

Sources: [Cloudflare](https://www.cloudflare.com/products/pages/),
[static request billing](https://developers.cloudflare.com/pages/functions/pricing/),
[Netlify](https://www.netlify.com/pricing/),
[AWS Amplify](https://aws.amazon.com/amplify/pricing/).

Domain renewals, payment fees, email providers, support/maintenance, and applicable
taxes are additional. Free static hosting does not eliminate those costs.

## Email comparison at an illustrative 25,000 subscribers

Assume four campaigns/month = 100,000 recipient sends. These are examples, not
a quote for the actual list.

| Approach                                              | Monthly example                                                                                                 | What to consider                                                                                                                                                                          |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keep current Wix Email Marketing                      | $49.99 reported by the user; verify which subscription this is                                                  | Likely competitive if it includes one million sends and the needed contact capacity. Website hosting may be a separate charge.                                                            |
| EmailOctopus standard                                 | $94.50 month-to-month at 20,001–25,000 subscribers, including 250,000 sends; $85/month equivalent paid annually | Managed editor, list and campaigns; not cheaper than the reported Wix amount at this example size.                                                                                        |
| EmailOctopus Connect + Amazon SES                     | $56/month platform fee at 20,001–25,000 subscribers, plus SES sending and data                                  | At 100,000 sends, base sending is about $10 on SES à la carte or $16 on Essentials. Rough base total $66–$72 before other charges.                                                        |
| SES with a separately operated newsletter application | SES sending alone about $10 or $16 per 100,000 sends, depending on plan                                         | Lowest raw send cost here, not an all-in newsletter service. Add the editor/application, storage, backups, scheduling, unsubscribe/bounce handling, deliverability work, and maintenance. |

Sources: [EmailOctopus live price list](https://emailoctopus.com/pricing.md),
[Amazon SES pricing](https://aws.amazon.com/ses/pricing/).
New SES account/region combinations may default to Essentials; à la carte is a
distinct pricing choice. Sending limits, account approval, and provider limits
also need checking before planning large campaigns.

A one-million-send allowance is capacity, not a cost obligation to send that many
messages. Compare providers using actual active subscribers and monthly sends.
Do not migrate to a free small-list tier intended for hundreds or a few thousand
contacts.

## Practical newsletter connection without moving the list

Wix supports a shareable standalone form with a mailing-list opt-in field.

1. In Wix, create a standalone form with email and a required, initially unchecked
   subscribe checkbox. Consider double opt-in.
2. Copy the actual share URL. Confirm the account's form/submission limits.
3. Set VITE_NEWSLETTER_SIGNUP_URL to that link; leave the API endpoint blank.
   The new site will open the real form. Wix will store the subscriber and send
   campaigns; the static host does not need a separate email-address database.
4. Test signup, confirmation, duplicate signup, unsubscribe, and list status.
5. Check whether the form and email plan will keep functioning after the proposed
   website subscription change. Do not cancel first.

[Wix standalone forms](https://support.wix.com/en/article/wix-forms-adding-and-setting-up-a-standalone-form),
[subscription fields and double opt-in](https://support.wix.com/en/article/wix-forms-managing-your-standalone-form-fields-8349888).
The code also supports a future native signup form using a real same-origin API,
but that API and its private provider credentials are not implemented in this
static frontend.

## Domain and Wix migration

1. Inspect the Wix invoices: identify website, Email Marketing, domain, apps,
   and business mailbox charges separately. Wix confirms website plans and email
   plans are different products. An email subscription is not automatically
   cancelled when a website plan is cancelled.
2. Export a secure backup of subscribed contacts and preserve unsubscribed,
   bounced, and suppressed records. A contact is not automatically an opted-in
   subscriber. Do not place the list in Git, website assets, or a client ZIP.
3. Keep the existing registrar unless there is a reason to move it. For a Pages
   apex domain, Cloudflare DNS/nameservers are required; a subdomain can use an
   external DNS CNAME after association in the Pages dashboard.
4. Copy existing DNS before edits. Preserve MX, SPF, DKIM, DMARC, ownership
   verification, and the existing mailbox subscription.
5. Preserve or redirect old Wix newsletter /so/... web-view URLs. Wix warns that
   domain-connected campaign URLs stop working when that domain is disconnected.
   Confirm the real surviving destination before creating redirects.
6. Deploy a test hostname, verify all services, metadata, Facebook, and deep
   links, then change the public domain. Keep Wix active for rollback until the
   move is verified.
7. Cancel only the redundant subscription after billing and data continuity are
   confirmed. No cancellation, DNS edit, email import, or send has been performed.

[Wix separate plans](https://support.wix.com/en/article/email-marketing-upgrading-your-email-marketing-plan),
[Wix cancellation behavior](https://support.wix.com/en/article/email-marketing-refund-policy-for-email-marketing-plans),
[Wix contact export](https://support.wix.com/en/article/wix-contacts-exporting-your-contacts),
[Cloudflare domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## Hosting setup when ready

Use a client-owned Cloudflare account and repository. Build with
npm run build:production and publish only dist, never the source directory.
Set the public environment values from .env.production.example in the hosting
dashboard. A Git deployment is convenient for updates; direct upload can also
publish the built static folder. Provider secrets belong in a backend's secret
store, never in VITE_ variables.

Stripe is intentionally deferred. Existing shop and membership services still
need real destinations or a separate implementation before release. Retaining
Wix store/member features may require keeping paid Wix functionality, so any
saving must include those dependencies.
