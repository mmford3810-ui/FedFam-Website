import fs from "node:fs";
const inventory = JSON.parse(
  fs.readFileSync("docs/research/inventory.json", "utf8"),
);
const archives = JSON.parse(
  fs.readFileSync("src/content/archives.json", "utf8"),
);
const mappings = {
  "/copy-of-home": ["/", "Client redirect; duplicate homepage consolidated."],
  "/clients": [
    "/community",
    "Client redirect; Connections substance incorporated.",
  ],
  "/copy-of-resources": [
    "/resources?category=Health+and+Wellness",
    "Client redirect; Wellness mission and peer support retained.",
  ],
  "/copy-of-outreach": [
    "/resources",
    "Client redirect; Resources purpose consolidated.",
  ],
  "/copy-of-connections": [
    "/about#pillars",
    "Client redirect; Outreach mission retained.",
  ],
  "/dashboard": [
    "/dashboard",
    "Public integration-information page; original member functionality inaccessible.",
  ],
  "/product-page/fedfam-wraparound-mugs-11-oz-white": [
    "/shop#mug",
    "Client redirect to observed product catalog; no commerce.",
  ],
  "/product-page/fedfam-custom-lapel-pin": [
    "/shop#pin",
    "Client redirect to observed product catalog; no commerce.",
  ],
  "/fedfam-music": [
    "/fedfam-music",
    "Preserved two original Spotify playlist destinations with neutral labels.",
  ],
  "/about-1": [
    "No public replacement",
    "Off-mission personal/template content. Retire with 410 after editorial approval; retained only in research.",
  ],
  "/what-we-do": [
    "No public replacement",
    "Builder placeholder copy. Proposed retirement, not evidence of FedFam services.",
  ],
  "/coming-soon-01": [
    "Research archive only",
    "Old promotional signup and mismatched media URL; no verified upcoming event/feed claim migrated. Decide archive/410 after review.",
  ],
  "/donation-thank-you-page": [
    "No public replacement",
    "Never imply payment completed. Review provider callbacks before deciding host retirement.",
  ],
  "/washington-state": [
    "Research archive only",
    "Empty historical business template; do not convert into an invented assistance list.",
  ],
  "/west-virginia": [
    "Research archive only",
    "Empty historical business template; do not confuse with regional Facebook group.",
  ],
  "/members": [
    "Membership decision pending",
    "Public shell only. Do not migrate protected data or create a fake account flow.",
  ],
  "/paywall": [
    "Membership decision pending",
    "Access-denied public view; no bypass attempted.",
  ],
  "/plans-pricing": [
    "Membership decision pending",
    "Uninspectable shell. No invented membership commerce.",
  ],
  "/pricing-plans/plans-pricing": [
    "Membership decision pending",
    "Source contains a free-plan membership offer. Provider/access semantics need authorized review.",
  ],
};
const lines = [
  "# Content migration map",
  "",
  "All decisions below require stakeholder approval before production. Client redirects exist only for clearly equivalent content. Other routes are not silently sent to the homepage. Original full text, links, image references, and headings remain in `research/`.",
  "",
  "| Source path | Proposed replacement | Treatment / rationale | Approval |",
  "|---|---|---|---|",
];
const inventoryLines = [
  "# Source content inventory",
  "",
  "Read-only public research, December 8, 2026. 55 responses, including sitemap/robots records. Original navigation, all extracted external links, image references, headings, and body text are retained in `research/*.json`. HTTP 200 does not establish a working feature, current availability, or reuse permission.",
  "",
  "| Source URL | Purpose/title | Sections | Links | Image references | Replacement | Approval |",
  "|---|---|---|---:|---:|---|---|",
];
for (const p of inventory) {
  const path = new URL(p.url).pathname;
  const archive = archives.find((a) => a.path === path);
  const xml = path.endsWith(".xml") || path === "/robots.txt";
  const [target, treatment] = archive
    ? [
        path,
        `Preserve as ${archive.name} historical 2018–2019 business record; current availability unconfirmed.`,
      ]
    : mappings[path] || [
        path,
        xml
          ? "Replace generated robots/sitemap configuration; old pricing sitemap not reused."
          : "Preserve route and substantive content; redesign navigation and function.",
      ];
  lines.push(`| ${path} | ${target} | ${treatment} | Required |`);
  inventoryLines.push(
    `| ${p.url} | ${p.title || "Sitemap / robots"} | ${(p.headings || []).join("; ").replaceAll("|", "/")} | ${p.links?.length || 0} | ${p.images?.length || 0} | ${target} | Required |`,
  );
}
lines.push(
  "",
  "## New consolidated destinations",
  "`/resources`, `/community`, `/news`, `/podcast`, `/contact`, `/privacy`, `/accessibility`, and `/search` add meaningful organization and discovery. Draft policies are explicitly unapproved. No new service, certification, leadership biography, member count, live news feed, or assistance offer is invented.",
  "",
  "## Preserved substance",
  "The original origin story, Facebook community, four pillars, motto, domestic/international reach, peer-support purpose, contact details, independent disclaimer, two known products, donation options, newsletter concept, podcast host/message, source-listed resource links, and regional directory are retained or reorganized. Historical state lists retain original path semantics. Obvious spelling mistakes may be corrected in editorial copy. Podcast testimonials remain in research pending usage permission.",
);
inventoryLines.push(
  "",
  "## Proposed additions and verification",
  "Four locally written resource pathways (career, wellness, professional development, and local support) are marked proposed in content and on cards. They lead to community/media concepts already present on the source, not newly endorsed relief programs. Resource dates remain null where unknown. Source-listed does not mean approved/current.",
  "",
  "## Existing navigation",
  "Main navigation: Home, Shutdown Assistance, Newsletter Sign Up, FedFam State Groups, Shop, Donate. Footer: Home, misnamed FedFam Travel (actually state groups), Shop, Member Dashboard, Shutdown Information, contact details, and signup. Homepage additionally links Facebook, Instagram, Substack, Spotify, and iHeart.",
  "",
  "## Current function and limits",
  "Public text/catalog/links are readable. Dashboard public shell, member/pricing flows, and some dynamically embedded assistance functionality could not be substantively inspected. No source form, checkout, or membership registration was submitted. Direct social group access was not confirmed. See `website-audit.md`, `link-review.json`, and `integration-requirements.md`.",
  "",
  "## Outdated or approval-dependent content",
  "Membership figures conflict. Historical 2018–2019/2023 offers, old launch/speaker messages, placeholder service copy, an unrelated personal page, and the mislinked media segment require editorial handling. Original stock/product image and testimonial rights need approval. The source pin price is an observation ($12.00), and the mug status was out of stock.",
);
fs.writeFileSync("docs/content-migration-map.md", lines.join("\n"));
fs.writeFileSync("docs/source-content-inventory.md", inventoryLines.join("\n"));
fs.writeFileSync(
  "docs/legacy-route-map.md",
  lines.join("\n").replace("# Content migration map", "# Legacy route map"),
);
const assets = JSON.parse(fs.readFileSync("docs/research/assets.json", "utf8"));
const unique = [...new Map(assets.map((a) => [a.src, a])).values()];
const assetLines = [
  "# Asset inventory",
  "",
  "Official logo: navy rectangular mark, white stacked FED/FAM typography and white border. On December 10, 2026 the user explicitly authorized use of the existing FedFam logo in this local demonstration. The unchanged research download is copied to `public/assets/brand/fedfam-official.png` and used in the header, footer, favicon, and clearly labeled catalog reference panels. Permission for a public production release remains part of organizational launch approval. The supplied navy/blue/red/cream palette is retained.",
  "",
  "| Local asset | Source | License/permission | Use | Replacement |",
  "|---|---|---|---|---|",
  "| `public/assets/images/community.webp` | https://images.unsplash.com/photo-1529156069898-49953e39b3ac | Unsplash License: https://unsplash.com/license | Illustrative connection photograph, locally stored WebP, 1400×788 | Optional approved FedFam photography |",
  "| `public/assets/images/family.webp` | https://images.unsplash.com/photo-1511632765486-a01980e01a18 | Unsplash License: https://unsplash.com/license | Illustrative four-person gathering at sunset, locally stored WebP, 1000×667 | Optional approved FedFam photography |",
  "| Inter files emitted to `dist/assets/` | `@fontsource/inter` | SIL Open Font License 1.1; copied to `public/assets/licenses/Inter-OFL.txt` | Local body/UI fonts | No |",
  "| Libre Baskerville files emitted to `dist/assets/` | `@fontsource/libre-baskerville` | SIL Open Font License 1.1; copied to `public/assets/licenses/Libre-Baskerville-OFL.txt` | Local editorial fonts | No |",
  "| Functional Lucide SVG icons | `lucide-react` npm package | ISC; copied to `public/assets/licenses/Lucide.txt` | Search, navigation disclosures, menu/close, external destinations, and success feedback only; decorative icon tiles removed | No |",
  "| `public/assets/brand/fedfam-official.png` | FedFam donation-page asset; unchanged copy of `docs/research/original-logo.png` | Explicit user permission for this local demonstration, December 10, 2026 | Header/footer identity, favicon, catalog reference; no logo alteration | Confirm production release authorization |",
  "| Catalog reference panels | Approved logo plus HTML/CSS typography | Local logo permission and project typography | Clearly labeled references, not photographs or product mockups | Approved actual product photos still needed |",
  "",
  "Public availability is not proof of reuse permission. Unsplash imagery is illustrative and does not identify the subjects as FedFam members, federal workers, or endorsers. Individual photographer attribution was not independently verified; source asset IDs and the governing license are recorded without inventing credits. No Wix CDN asset is hotlinked by the application. Original source photos marked AdobeStock, Getty, or Shutterstock were not reused.",
  "",
  "## Original public asset references",
  "Each entry below records a distinct image URL from the crawl. Full per-page associations are retained in `research/assets.json`. Unless explicitly stated above, reuse rights are **unknown**, local filename is **none**, and the asset is **not shipped**. Obtain written permission or a licensed replacement if selected for launch.",
  "",
  "| Original URL | Observed alt text | Source page | Reuse status |",
  "|---|---|---|---|",
];
for (const a of unique)
  assetLines.push(
    `| ${a.src || "No src exposed"} | ${(a.alt || "None").replaceAll("|", "/")} | ${a.page} | ${a.src?.includes("d2b3f1_3f1651c32b8b44d5bd3d330102bebfb6") ? "Official logo: local use authorized; original file stored locally" : "Unknown; not used"} |`,
  );
assetLines.push(
  "",
  `${assets.length} per-page image references; ${unique.length} unique image URLs. Some Wix URLs are low-resolution/blurred variants. Research screenshots are audit evidence only and are not runtime assets.`,
);
fs.writeFileSync("docs/asset-inventory.md", assetLines.join("\n"));
fs.mkdirSync("public/assets/licenses", { recursive: true });
for (const [source, dest] of [
  ["@fontsource/inter/LICENSE", "Inter-OFL.txt"],
  ["@fontsource/libre-baskerville/LICENSE", "Libre-Baskerville-OFL.txt"],
  ["lucide-react/LICENSE", "Lucide.txt"],
])
  fs.copyFileSync("node_modules/" + source, "public/assets/licenses/" + dest);
console.log("Wrote source, migration, legacy, and asset inventories.");
