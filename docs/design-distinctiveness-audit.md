# FedFam design distinctiveness audit

Revision date: December 10, 2026. The user chose a warm editorial community-publication direction and authorized the existing official logo for this local demonstration.

## Scope and method

Inspected 43 routes at 1440px and 390px before and after: all 18 primary routes, 24 historical state archives, and the custom 404. That is 86 route/viewport observations per pass. All source templates, headings, icons, copy, forms, and content modules were reviewed. Before/after screenshots and machine inventories are in `design-audit/before/` and `design-audit/after/`. This is an editorial judgment about template-like cues, not a forensic claim about how another website was made.

## Findings addressed

| Page | Template-like cues before | Change implemented |
|---|---|---|
| / | Floating heart/photo badge; six pastel icon tiles; repeated outline pillar icons; interchangeable slogan headings. | Approved official logo, publication masthead, resource index, typographic founding-history panel, text-led pillar essays, and asymmetric media feature. |
| /about | Four standard icon-and-description columns, matching many other feature sections. | Named pillar essays, source-grounded history, a stronger typographic hierarchy, and the official identity. |
| /resources | Identical bordered two-column cards and a blue shield notice. | A library layout that separates category, entry text, provider, and action; a labeled text notice. |
| /unemployment | Six uniform icon cards and a slogan-led title. | A direct page title and assistance rows organized around the actual task, explanation, and resource link. |
| /shutdownresources | Promotional phrasing above utilitarian archive content; generic card/alert treatment. | Named information/archive sections, restrained rules, and clear historical context. |
| /community | Repeated people/heart/mail glyphs and three equal boxed panels. | Text-led participation notes, distinct national/local pathways, and less ornamental framing. |
| /stategroups | 31 repeated map pins and the same full paragraph repeated across 31 boxed entries. | Alphabetical directory rows with real geographic abbreviations, designation, region, and a direct group link. |
| /news | Three familiar outline glyphs presented as equally weighted channel cards. | A typographic FedUpward feature beside compact Substack/newsletter editorial notes. |
| /podcast | Oversized generic headphone icon acting as podcast artwork. | An editorial type treatment with the actual program name and host; no invented official cover art or audio player. |
| /newsletter-sign-up | Envelope glyph, aspirational slogans, and a floating-style signup panel. | A direct title, concrete newsletter value, and an editorial form panel with the same truthful demo behavior. |
| /shop | Coffee/award library glyphs used as product illustrations. | Clearly labeled typographic catalog references using the approved logo; actual product photography still requires permission. |
| /donate | Decorative heart, shield, and lock imagery; repeated icon pillars. | Mission text and contribution choices carry the hierarchy; controls and demo disclosure remain clear. |
| /contact | Generic email/phone illustrations beside already obvious contact headings. | Clear email/telephone typography and purpose-led resource pathways. |
| /privacy | A marketing-style privacy headline on an unapproved legal draft. | A direct draft privacy title, readable prose, and restrained editorial navigation. |
| /accessibility | A broad community slogan in place of a clear accessibility title. | A direct accessibility title with existing keyboard/support information preserved. |
| /dashboard | An abstract introductory slogan obscured the integration-information purpose. | A clear member-dashboard information title without introducing fake authentication. |
| /search | A decorative book icon for an empty result state. | Plain-language empty results; the search icon remains a familiar functional control. |
| /fedfam-music | A generic music glyph and a vague headline. | A direct community-playlist title and the preserved source-listed listening destinations. |
| 24 historical state routes | The same generic shield notice and promotional page framing were repeated on every archive. | Shared editorial navigation, explicit historical labels, readable source lists; historical content and destinations retained. |
| Custom 404 | Overfamiliar family-themed error copy. | Direct page-not-found wording and useful recovery links. |

## Measured icon changes

Counts below are Lucide SVG nodes within the main content, not scores of design quality. Necessary search, external-link, navigation, and success icons are deliberately retained. Geographic abbreviations are actual wayfinding information, not replacement decorative symbols.

| Route | Before | After |
|---|---:|---:|
| / | 22 | 2 |
| /about | 6 | 0 |
| /stategroups | 64 | 32 |
| /news | 8 | 3 |
| /podcast | 4 | 3 |
| /donate | 7 | 0 |
| /contact | 2 | 0 |
| /shop | 3 | 0 |

## What makes the new system FedFam-specific

The original stacked FED/FAM mark anchors the masthead. Publication-style columns, serif headlines, navy rules, and restrained red annotations form a consistent hierarchy. The 2018–2019 founding history and official motto supply the story section, rather than invented impact claims. Resources read as library entries; regional groups as a geographic directory; media as an editorial feature; forms as straightforward tasks. The previous floating image labels, oversized decorative glyphs, pastel icon art, and repeated boxed-feature layouts have been removed. Typography remains locally hosted Inter and Libre Baskerville, as required by the original brief. No new font or paid dependency was added.

## What remains intentionally familiar

Search, menus, close controls, disclosure chevrons, external-link indicators, and validation feedback use standard patterns for usability. Donation frequency/amount controls and form validation keep the tested behavior. Resources, archives, membership visibility, demo privacy, and noindex safeguards retain their previous meaning.

## Remaining opportunity

The two licensed photographs are still illustrative stock images. They are not presented as FedFam members. Approved photographs from actual FedFam gatherings would be the strongest next improvement to authenticity. Product photos remain pending permission; the catalog panels are explicitly not product photographs. No testimonials, articles, staff, events, usage statistics, or live integrations were invented for visual effect. Production logo release approval remains separate from the user’s local-demo permission.

## Validation

The completed design is checked with strict TypeScript, lint, production build, 23 unit tests, 24 Playwright scenarios, six responsive widths, keyboard navigation, and automated accessibility checks. The first post-redesign run caught a visible-label/accessibility-name mismatch in the logo link; the label now includes the visible motto and the full rerun passed. See `qa-report.md` and `qa-results.json`.

Final after-audit overflow observations: 0 out of 86.