# Website audit

Research date: December 8, 2026. Sources: the public [FedFam homepage](https://www.fedfam.org/), [About](https://www.fedfam.org/about), [directory](https://www.fedfam.org/stategroups), [shutdown information](https://www.fedfam.org/shutdownresources), and the additional routes listed in `source-content-inventory.md`. The read-only crawler followed navigation and both sitemap children; it recorded 55 responses and 445 image references. It did not authenticate, submit forms, purchase, donate, or alter the site.

## Observed issues and replacement behavior

| Finding | Evidence | Demonstration response |
|---|---|---|
| Conflicting audience statistics | Homepage includes both 30,000 and 60k references | Membership metric hidden behind confirmed/value configuration; no invented number |
| Navigation hides mission and media | Main navigation omits About; podcast and social channels are spread through the homepage | Mission-led homepage, About, consolidated News, Podcast, and two clear community pathways |
| Fragmented resource discovery | Assistance page exposes three category headings; detailed shutdown page is a long list | Searchable, typed resource library; category/audience controls and a six-path assistance guide |
| Stale availability language | September 2023 offers and references to 2018–2019 assistance | Historical-only articles and state records; source-listed current pathways say to confirm availability |
| Confusing regional links | Footer “FedFam Travel” points to state groups; Vermont text spans two anchors | Correctly named state directory with 31 entries, exact destination URLs, alphabetic results |
| Different social identities | Header/footer Instagram fedfam2023; homepage fedfam2026 | Supplied/newer homepage destination retained, identity conflict recorded for confirmation |
| Membership uncertainty | Dashboard responds 200 but has no inspectable public content; members/pricing/paywall have shells or access prompts | Public resources without login; dashboard integration information without a fake account system |
| Legacy copy routes | `/copy-of-georgia` actually lists Illinois business allies; `/copy-of-virginia` lists Virginia | Preserve actual state identities and historical purpose at those paths |
| Template and off-mission content | Additional sitemap pages include generic builder copy and an unrelated personal page | Research retained; no invented organizational staff, services, or affiliations migrated from these pages |
| Misleading legacy media label | Coming-soon page labels a segment as MSNBC while its text link targets a different podcast episode | No claim or embed migrated as a verified MSNBC item; stakeholder editorial review required |
| Minimal signup context | Newsletter page has a short form and success text | Value proposition, labeled email, validation, demo consent, and truthful simulation confirmation |
| Donation integration uncertainty | Source donation form plus a Venmo destination | Preserve frequency and amount choices, with a safe local preview and no live payment action |
| Merchandise observations | Mugs: 11 oz white, out of stock; pin: $12.00 | Two-product catalog, observed status/price labels, no purchasing |
| Heading and date inconsistency | Multiple homepage H1s; “Updated List As Of September 30th” lacks a clear year | One meaningful H1 per page; no fabricated last-reviewed dates |

## Desktop and mobile inspection

The in-app browser host was unavailable. Because the brief explicitly requests Playwright, a read-only Playwright script captured the live homepage, directory, and shutdown page at 390px and 1440px. Files are in `research/screenshots/`; observations are in `research/visual-audit.json`. In those snapshots all three live pages exceeded the 390px viewport width; none exceeded 1440px. This is a snapshot finding, not a claim about every device or every runtime state. The replacement is tested at all six requested widths.

Some Wix animated/lazy sections had not revealed their full visual content in the source captures. Those screenshots therefore document the observed initial render, not every final animation state. The extracted public text, headings, and URL records provide the corresponding content inventory.

## Limits

Some browsing-tool reads failed for dashboard, Georgia-copy, social destinations, and sitemap. Direct public HTTP later returned the Georgia-copy (Illinois), both sitemap children, and a dashboard shell. Neither HTTP 200 nor presence in a sitemap proves that a feature works. Facebook/Instagram access and private group activity remain unverified; no login was attempted. Some source assistance content appears to depend on embeds/dynamic functionality and exposed only headings during extraction. No newsletter provider, live payment, or member flow was tested on the original site.

Original testimonials are reviews of the FedUpward Podcast. Usage authorization is unknown, so no quotes are displayed. Original brand/stock/product assets are inventoried, but public download does not establish reuse permission. Update December 10: the user authorized the original FedFam logo for this local demonstration, and it now replaces the temporary text wordmark without alteration. Product photographs still require permission; the catalog reference panels are clearly labeled. The supplied palette is retained. See `design-distinctiveness-audit.md` for the separate audit and redesign of the local demonstration.

## External link observations

`link-review.json` records 26 unique public resource/media URL checks: 23 HTTP-success responses, one HTTP 403 (CareerOneStop access restriction), and two HTTP 404 responses (the original OMB contingency-plan destination and Business News Daily resource). The two unavailable records remain in the historical library with explicit notices and working actions to the original FedFam listing for provenance. HTTP 200 does not establish substantive currency or current relief availability. This link check does not fill in an organizational content-review date.

## Priorities before launch

Approve identity/content and image rights; verify provider links and dates; review historical archive placement; reconcile membership and Instagram identity; specify integration ownership and member migration; approve legal drafts; configure hosting, security headers, redirects, and domain rollback. No shutdown is asserted to be happening now.
