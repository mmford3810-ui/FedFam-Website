# Wix newsletter and CRM integration

Visitors stay at **/newsletter-sign-up** on the new FedFam website.

The page embeds the existing **FedFam Newsletter - Website Signup** Wix form
through the same-origin /api/newsletter-form route. The existing form ID is
5e58711a-b29e-428c-935f-467a77ad2510. Its destination is stored as the encrypted
Worker secret WIX_NEWSLETTER_FORM_URL, keeping the personal account prefix out
of public FedFam navigation links and the frontend bundle.

The browser iframe ultimately loads the existing Wix-hosted form. Its underlying
Wix account address is unchanged, as approved. This solution does not rename the
account-wide prefix or affect other form links.

The existing form's required email, newsletter consent, and double opt-in remain
managed by Wix. Contacts continue into Wix CRM and campaigns continue through
Wix Email Marketing. A signup is not a subscription until the recipient confirms.

Original Wix website content, contacts, campaigns, subscription plans, sending
settings, and existing forms have not been changed by this website update.

## Verify

1. Open the live FedFam /newsletter-sign-up page on mobile and desktop.
2. Confirm the form is visible and branded FedFam.
3. Use an authorized test address, actively select newsletter consent, submit,
   and confirm the email.
4. Check the contact and final subscription status in Wix.
5. Verify unsubscribe through a test campaign.
6. Keep sender-domain authentication and email-related DNS records intact.

A prior test reached Wix CRM as Subscription Pending. The current update does
not silently submit another test or assume final confirmation happened.

If an extension blocks Wix content, allow the embedded form or contact FedFam.
The site's CSP permits the existing Wix form frames. Never proxy a newsletter
signup by inventing success or automatically selecting consent.

## Remaining Wix services

The new pin shop and Stripe donations use native Worker routes rather than
redirecting to the old Wix website. TeePublic handles T-shirts separately.
Existing member sign-in remains a separate service/migration action item.

Before cancelling any Wix website plan, have the owner confirm that CRM,
Forms, Email Marketing limits, branding, and billing continue to meet FedFam's
needs. This update does not cancel plans or move email DNS.
