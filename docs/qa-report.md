# QA report

Latest design validation: December 10, 2026 (initial implementation December 8). Environment: Windows, Node 25.6.1, npm 11.9.0, Vite 8.4.2, React 19.3.1, TypeScript 6.0.3, Vitest 4.1.12, Playwright 1.65.2 / Chromium 159. Tests were executed against the completed static production build with demo behavior enabled. Raw browser results: `qa-results.json`; dependency review from the initial installation: `dependency-audit.json`. No dependencies changed in the editorial pass.

## Executed results

| Check | Actual result |
|---|---|
| Dependency installation | Succeeded; project lockfile included |
| `npm run typecheck` | Passed, strict TypeScript, no diagnostics |
| `npm run lint` | Passed, no warnings or errors in final run |
| `npm run test` | **23 passed**, 1 file, zero failures |
| `npm run build` | Passed; Vite compiled 2,245 modules and generated `dist/` |
| Build metadata generation | 18 unique route metadata documents, robots, sitemap, Organization JSON-LD, example headers/rewrite rules |
| `node scripts/metadata-test.mjs` | **8 assertions passed**: noindex, absence of demo canonical, schema presence, robots, X-Robots-Tag, route titles, empty demo sitemap |
| `npm run test:e2e` | **24 passed**, zero retries/failures; 23.8 seconds in the latest standalone-folder validation run |
| Responsive layout | All 18 primary routes at 375, 390, 768, 1024, 1440, 1920px; no document-level horizontal overflow |
| Automated accessibility | Zero reported tagged WCAG A/AA rule violations across 18 primary pages at both 390px and 1440px, plus mobile-menu and invalid-donation states |
| Keyboard behavior | Skip link, main-content focus, desktop disclosure/Escape, mobile dialog focus confinement/Escape/return, and navigation passed |
| Content integrity | 31 exact source-listed geographic destinations; 26 typed resources; 24 historical state lists; unknown review/publication dates stay null |
| Navigation/metadata | One H1 per primary page, unique titles, known internal destinations, loaded images, 404, six semantic legacy aliases, and no page JavaScript errors passed |
| Historical routes | All 24 state historical pages rendered, with historical warning and readable saved records |
| Newsletter | Invalid address, consent requirement, success disclosure, cleared field, no outgoing form traffic, no local/session storage, and no application cookies passed |
| Donations | One-time/monthly/yearly choices, custom negative-value validation, amount preview, truthful simulation, absent payment fields, and no outgoing form traffic passed |
| Merchandise/contact | Exactly two products; mug out-of-stock and order-disabled states; source-listed pin price; mailto/tel and independence disclaimer passed |
| Production adapter guard | Newsletter, donation, and commerce methods reject simulated use when mode is production |
| `npm audit` | **0 known vulnerabilities**, including development dependencies, after updating the test runner |

All acceptance checks above were actually run; targets such as Lighthouse 90+ are not represented as measured scores.

## Visual review and evidence

Local desktop and mobile screenshots are in `screenshots/`. The homepage hierarchy, photo cropping, readable text, card layouts, footer, and responsive navigation were visually inspected. Dedicated resource/donation/directory captures support demonstration review. Local fonts and all site images are served from the project; the runtime does not hotlink the Wix CDN.

The source site's homepage, directory, and shutdown page were captured read-only at 390px/1440px (`research/screenshots/`). Source captures show initial Wix render/lazy-animation limitations; extraction records contain the full publicly exposed text. The in-app browser host was unavailable, so the explicitly requested Playwright workflow provided browser verification.

## Defects identified and corrected

- Updated Vitest after the initial dependency audit reported three advisory entries, including critical transitive test-runner advisories. Final audit is clear.
- Replaced unavailable Lucide brand exports with accessible generic interface symbols and labels.
- Corrected Node JSON import attributes in the browser tests and shared page-content export.
- Replaced fragile source-text metadata extraction with shared JSON page metadata so formatting cannot silently remove route metadata.
- Fixed screenshot timing to await loaded page headings, font readiness, and image decoding rather than capturing the loading state.
- Kept business archives separate from state-group membership; made archived listings readable and corrected Massachusetts display spelling while retaining the legacy URL.
- Added explicit unavailable-link records for the two known source HTTP 404s. Their visible actions lead to the original FedFam listing, preserving provenance without sending the main action to a known missing destination.
- Increased new reading text to 16px across viewport sizes and removed duplicate external-link icons from footer icon controls.

## Link-review limits

The 26 public resource/media URL checks produced 23 HTTP-success responses, one access restriction (403), and two missing destinations (404). The JSON report records each response. HTTP success is not substantive verification or proof of current assistance. Facebook/Instagram group access and activity were not confirmed. All relevant production URLs still require owner review. No original signup, transaction, private dashboard, or access-restricted functionality was exercised.

## Remaining verification and production work

No Lighthouse run, full manual screen-reader audit, Safari/Firefox run, real-device test, legal review, provider sandbox integration, or hosted security-header/DNS validation was performed. Automated accessibility results do not establish full WCAG compliance. The initial static app renders body content with JavaScript; route metadata is emitted as static HTML, and full prerendering remains a production decision. SPA fallback may give an unknown URL HTTP 200; host-specific true-404 handling needs review.

The official logo is used unchanged with user permission for the local demonstration; its production release remains part of organizational launch approval. Product photos await permission; illustrative photography may be replaced with approved community images. Podcast reviews are not published without permission. No current membership count, shutdown status, aid eligibility, tax deductibility, stock synchronization, live feed, or completed subscription/payment/order is claimed. Provider integration, membership migration, policy approval, hosting, redirects, domain/DNS and rollback remain launch dependencies.

## Editorial redesign regression review

All 43 routes were captured at both 1440px and 390px before and after the design pass. Decorative icon systems, floating photo callouts, repeated pastel artwork, and boxed feature layouts were replaced with the approved logo and editorial typography/layout. Familiar functional search/menu/disclosure/external-link/success icons remain. The first regression run caught a logo link whose accessible label omitted its visible motto; the name now includes that text, and the subsequent complete browser run passed with zero tagged automated accessibility violations. The development server was restarted after removing a shared component export to clear a stale Vite hot-refresh module error; fresh local page verification succeeded. Detailed page-by-page findings are in `design-distinctiveness-audit.md`, and the visual comparison is `design-audit/index.html`.

## Standalone project relocation

On December 10, 2026 the entire project was moved to `C:\Users\Matt\Documents\fedfam-redesign`, outside the dropshipping workspace. The independent Git repository, dependencies, source, configuration, assets, build output, tests, documentation, and audit evidence moved together. The former nested project folder was removed by the move, and no FedFam references remain in the dropshipping source files.

Typecheck, lint, 23 unit tests, production build, eight metadata assertions, and all 24 browser scenarios passed from the new project directory. Generated test reports use the new path. The live development server was restarted from the standalone folder at http://127.0.0.1:5174/.