import fs from "node:fs";
import {
  releaseEnvironment,
  requireProductionBuildConfiguration,
} from "./check-production.mjs";

const env = releaseEnvironment();
const production = env.VITE_DEPLOY_ENV === "production";
if (production) requireProductionBuildConfiguration(env);
const identity = JSON.parse(
  fs.readFileSync("src/content/identity.json", "utf8"),
);
const origin = production ? new URL(env.VITE_PUBLIC_ORIGIN).origin : "";
const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
let html = fs.readFileSync("dist/index.html", "utf8");
const pages = JSON.parse(fs.readFileSync("src/content/pages.json", "utf8"));
const archives = JSON.parse(
  fs.readFileSync("src/content/archives.json", "utf8"),
);
const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: identity.name,
  url: identity.website,
  email: identity.email,
  telephone: identity.phone,
};
html = html.replace(
  "</head>",
  '<meta property="og:image" content="' +
    origin +
    '/assets/images/federal-workers.jpg"/>' +
    '<script type="application/ld+json">' +
    JSON.stringify(organization) +
    "</script></head>",
);
function routeHtml(page, indexable) {
  return html
    .replace(
      /<title>.*?<\/title>/,
      "<title>" + escape(page.title) + " | FedFam</title>",
    )
    .replace(
      /(<meta name="description" content=")[^"]*/,
      "$1" + escape(page.description),
    )
    .replace(
      /(<meta property="og:title" content=")[^"]*/,
      "$1" + escape(page.title) + " | FedFam",
    )
    .replace(
      /(<meta property="og:description" content=")[^"]*/,
      "$1" + escape(page.description),
    )
    .replace(
      'content="noindex,nofollow"',
      'content="' +
        (production
          ? indexable
            ? "index,follow"
            : "noindex,follow"
          : "noindex,nofollow") +
        '"',
    )
    .replace(
      "</head>",
      production
        ? '<link rel="canonical" href="' +
            origin +
            escape(page.path) +
            '"/></head>'
        : "</head>",
    );
}
for (const page of [
  ...pages,
  ...archives.map((archive) => ({
    path: archive.path,
    title: archive.name + " — Historical archive",
    description:
      "Historical FedFam assistance records. Past offers may no longer be available.",
  })),
]) {
  const indexable =
    !["/search", "/dashboard", "/admin/orders", "/checkout/return"].includes(
      page.path,
    ) && !archives.some((archive) => archive.path === page.path);
  const directory = page.path === "/" ? "dist" : "dist" + page.path;
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(directory + "/index.html", routeHtml(page, indexable));
}
fs.writeFileSync(
  "dist/404.html",
  routeHtml(
    {
      path: "/404",
      title: "Page not found",
      description: "Find your way back to FedFam resources and community.",
    },
    false,
  ),
);
fs.writeFileSync(
  "dist/robots.txt",
  production
    ? "User-agent: *\nAllow: /\nDisallow: /search\nDisallow: /dashboard\nDisallow: /admin/\nDisallow: /checkout/\nDisallow: /api/\nSitemap: " +
        origin +
        "/sitemap.xml\n"
    : "User-agent: *\nDisallow: /\n",
);
fs.writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    (production
      ? pages
          .filter(
            (page) =>
              ![
                "/search",
                "/dashboard",
                "/admin/orders",
                "/checkout/return",
              ].includes(page.path),
          )
          .map(
            (page) =>
              "<url><loc>" + origin + escape(page.path) + "</loc></url>",
          )
          .join("")
      : "") +
    "</urlset>",
);
fs.writeFileSync(
  "dist/_headers",
  "/*\n  Strict-Transport-Security: max-age=31536000\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n" +
    "  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n" +
    "  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'self' https://www.facebook.com https://*.wixforms.com; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests\n" +
    (production ? "" : "  X-Robots-Tag: noindex, nofollow\n") +
    "\n/admin/*\n  ! Cache-Control\n  Cache-Control: no-store, private\n  ! Referrer-Policy\n  Referrer-Policy: no-referrer\n" +
    "\n/checkout/*\n  ! Cache-Control\n  Cache-Control: no-store, private\n  ! Referrer-Policy\n  Referrer-Policy: no-referrer\n",
);
const redirects = [
  ["/copy-of-home", "/"],
  ["/clients", "/community"],
  ["/copy-of-resources", "/resources?category=Health+and+Wellness"],
  ["/copy-of-outreach", "/resources"],
  ["/copy-of-connections", "/about#pillars"],
  ["/product-page/fedfam-custom-lapel-pin", "/shop#pin"],
];
fs.writeFileSync(
  "dist/_redirects",
  redirects.map(([from, to]) => from + " " + to + " 301").join("\n") + "\n",
);
if (production) fs.rmSync("dist/mobile-preview.html", { force: true });
console.log(
  "Generated public metadata, historical routes, redirects, and 404 page (" +
    (production ? "production" : "staging") +
    ").",
);
