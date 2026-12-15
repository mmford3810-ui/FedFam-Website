# Production launch checklist

## Completed in this checkout

- Public stakeholder/review copy and simulated success flows removed.
- Approved editorial design, resource directory and live Facebook feed preserved.
- Unverified prices/stock and pending product-photo labels removed.
- Real newsletter API/hosted-form connection paths prepared.
- Stripe explicitly deferred; payment UI cannot claim a completed donation.
- Production configuration gate, content scan, canonical metadata, sitemap,
  route HTML, historical metadata, legacy redirects and 404 output prepared.
- Production output excludes the mobile review wrapper.
- Provider secrets remain outside public frontend configuration.

## Required before launch

- [ ] Verify active opted-in subscriber count and actual campaign frequency.
- [ ] Verify Wix website, email, domain, apps and mailbox invoice line items.
- [ ] Configure and test the real newsletter subscribe destination/API.
- [ ] Verify subscriber storage, confirmation, unsubscribe and suppression behavior.
- [ ] Connect and test the official shop and existing member sign-in service.
- [ ] Confirm member/account migration needs; public links do not replace auth.
- [ ] Confirm current merchandise details, prices, shipping and fulfilment.
- [ ] Review privacy wording against selected providers and actual practices.
- [ ] Confirm canonical domain, registrar/DNS access and mail records.
- [ ] Plan redirects for legacy Wix campaign web-view URLs.
- [ ] Run lint, tests, build, public audit and the production configuration check.
- [ ] Verify the hosted artifact, response headers, HTTPS, mobile and deep links.
- [ ] Document rollback, monitoring ownership and cancellation timing.
- [ ] Change DNS only after the replacement and service connections are verified.

Stripe is intentionally deferred by the latest user instruction. Keep
VITE_DONATIONS_ENABLED=false until real checkout and signed webhook handling are
implemented and verified. Do not treat a browser success page as payment proof.
