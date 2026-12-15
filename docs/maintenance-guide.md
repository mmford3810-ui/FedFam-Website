# Maintenance guide

## Editing content

- Identity/contact source: `src/content/identity.json`; external channel destinations, announcement, membership visibility, and feature flags: `src/config/site.ts`.
- Mission/pillars/help entry points: `src/content/organization.ts`.
- Resource records: `src/content/resources.json`, constrained by `Resource` in `src/content/types.ts`.
- Geographic directory: `src/content/communities.json`, constrained by `Community`.
- Product observations and media destinations: `products.ts` and `media.ts`.
- Geographic abbreviations for the directory: `geography.ts`. These are text wayfinding labels, not new brand icons.
- Titles/descriptions and generated route metadata: `pages.json`, exposed through `pages.ts` to the application and search index.
- Historical state lists: `archives.json`; preserve original paths, original source provenance, and the historical warning.

Do not infer an approval date from a fetch date. `publishedDate` and `lastReviewedDate` stay null until actually known/reviewed. Source-listed means the original FedFam page contained a link; it does not establish present availability or endorsement. For a new proposal, keep `verificationStatus: proposed`. Move historical offers into the archive and never mark them active because their HTTP response succeeds.

Membership remains hidden until an authorized stakeholder confirms both value and display wording. Change `membership.confirmed` and `membership.value` together after recording approval. Directory entry count is computed from local data and labeled as directory entries, not active groups or people served.

## Research workflow

`npm run research` performs a fresh public crawl and writes `docs/research/`. Do this only for an intentional refresh. `node scripts/import-content.mjs` rebuilds initial content and the source inventory from those records; it **overwrites resource/community/archive JSON**, so review and preserve editorial changes first. Follow with `node scripts/refine-archives.mjs` to restore readable archived list entries. Prefer editing curated content directly for routine maintenance. Never bypass an access restriction to verify a resource.

`node scripts/source-visual-audit.mjs` records read-only desktop/mobile source snapshots. `node scripts/link-review.mjs` (when used) records HTTP observations only; classify blocked/timeout results manually. Do not confuse this with substantive content or eligibility review.

## Regular care

Assign an owner to resource review, directory checks, policy drafts, provider configuration, and asset permission records. Confirm provider identity, purpose, availability, audience, location, and terms before changing a listing. Validate external links and approved content before launch and after major workforce events. Check dependency advisories, test a deliberate update on a branch, and retain the lockfile; do not use automatic major upgrades without review.

Run the documented checks after changes. The end-to-end suite checks all primary routes at 375, 390, 768, 1024, 1440, and 1920px. It also runs automated WCAG rule checks at desktop/mobile widths, verifies keyboard behavior, and checks simulated forms for outgoing requests/storage. Supplement automation with screen-reader review, keyboard-only use, zoom/reflow, high-contrast, and Safari/Firefox testing before launch.

Use `npx prettier --write src tests scripts *.ts *.json *.html` to format source. Do not modify generated `dist/` files by hand; rebuild. Keep actual credentials outside the static app and never commit them.

The editorial design is in `src/editorial.css`, with shared pillar/media layouts in `src/components/Editorial.tsx`. Keep familiar icons only when they explain a control or status. Avoid reintroducing decorative icon tiles, generic photo badges, fake cover art, or made-up impact figures. To repeat the full visual audit against a running local dev server, run `node scripts/design-review.mjs before` before edits, then `node scripts/design-review.mjs after` and `node scripts/design-report.mjs` after the final page changes. These overwrite their respective screenshot inventories. Do not format or mutate application modules during a running capture; restart Vite if changing shared exports leaves a stale hot-refresh error.
