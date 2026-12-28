# FedFam Stripe branding — owner action

Open the correct account:
https://dashboard.stripe.com/acct_1S1Vs8RmjVQXoC9y/dashboard

The website now sends FedFam checkout-header branding, its official logo and
matching colors on each new pin/donation Checkout Session. This does not override
Stripe's required legal information, receipts or account statement prefix.

## Update these settings

1. Settings > Business > Business details > Public details > Edit.
   Set the customer-facing business name to FedFam. Use info@fedfam.org as support
   email and the organization's approved support phone/address. Verify the public
   website URL and privacy URL. Keep legal identity, EIN, representative and bank
   ownership accurate; do not substitute a marketing name into verification fields.
2. In business/public details, set the statement descriptor to FEDFAM and inspect
   the shortened descriptor/prefix. It must reflect the recognized business/DBA.
   A transaction suffix alone cannot remove a personal-name prefix.
3. Settings > Business > Branding > Email receipts: use FedFam artwork/colors
   and review the receipt preview. Stripe requires receipt artwork to be square,
   at least 128px, PNG/JPG, under 512KB; provide an approved suitable logo.
4. Settings > Business > Customer emails: verify Successful payments receipts are
   enabled. Review recurring-payment emails and the support information as well.
5. Inspect a fresh pin checkout, a one-time gift and recurring gift. Check the
   account's receipt preview and statement preview for the personal name.
   Previously emailed receipts are not rewritten by these changes.

If the legal business name is Jason Coleman, the authorized account owner must
correct/verify the organization's legal setup with Stripe. The website cannot
conceal required legal receipt information. Do not change payouts/bank details.

No Stripe account setting was edited during this website update. Account access
is not connected in this session; the owner requested these exact instructions.
No payment was made and no receipt email was sent.

References:
- https://docs.stripe.com/receipts
- https://docs.stripe.com/get-started/account/statement-descriptors
- https://docs.stripe.com/api/checkout/sessions/create
