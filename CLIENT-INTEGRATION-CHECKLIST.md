# FedFam client handoff

Start with PRODUCTION-HANDOFF.md and STRIPE-BRANDING.md for the latest finishing review.

## Website and commerce

- Review https://fedfam-website.mmford3810.workers.dev/.
- Confirm the pin's existing $12 USD price and free domestic/international
  shipping remain correct.
- Confirm initial stock 100; use /admin/orders for future available-stock changes.
- Complete the secure Stripe setup in COMMERCE-OPERATIONS.md if not already done.
- Verify a sandbox payment, webhook, receipt branding and complete delivery details before announcing checkout.
- Set a unique strong dashboard password using scripts/rotate-admin-password.ps1 before handing over staff access.
- Confirm fulfillment contact/process, returns, shipping restrictions if any, and
  applicable tax settings. Existing source information has been preserved.
- Assign staff who will fulfill pin orders and respond to customer questions.
- Provide the team password privately; rotate it when access changes.
- Verify https://www.teepublic.com/user/fedfam and its separate fulfillment.

## Donations

- Complete STRIPE-BRANDING.md so the public business name, receipts and statement descriptor identify the correct organization.
- Verify Stripe one-time and recurring gifts, receipts, and subscription support.
- Confirm Venmo @Fed_Fam and Zelle FEDFAM INC / info@fedfam.org.
- Reconcile Venmo and Zelle separately from Stripe records.
- Use Stripe for refunds and recurring-payment history.

## Wix newsletter

- Keep the existing FedFam form, CRM, consent, and double opt-in.
- Verify the embedded form on /newsletter-sign-up and complete an authorized
  subscription-confirmation test.
- Verify an unsubscribe and a campaign send.
- Keep email authentication records and the required Wix email subscription.

## Before moving fedfam.org

- Supply an independent working member sign-in service or resolve membership
  migration. The existing /dashboard link cannot point back to the replacement.
- Verify all client-approved policies and contact information.
- Confirm DNS ownership and preserve MX/SPF/DKIM/DMARC.
- Update the public build origin, Worker origin, and Stripe webhook together.
- Confirm Cloudflare rollback and D1 backup/restore access.
- Cancel or change Wix plans only after the owner confirms which email/CRM/form
  features will continue. No cancellation or original-site change is included
  in the current deployment.

See DEPLOYMENT.md for the exact GitHub and Cloudflare configuration.
