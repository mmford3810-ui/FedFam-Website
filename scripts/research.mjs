import { writeFile, mkdir } from "node:fs/promises";
import { load } from "cheerio";
const base = "https://www.fedfam.org";
await mkdir("docs/research", { recursive: true });
const queue = [
  "/",
  "/about",
  "/unemployment",
  "/shutdownresources",
  "/stategroups",
  "/newsletter-sign-up",
  "/shop",
  "/donate",
  "/dashboard",
  "/copy-of-home",
  "/copy-of-virginia",
  "/copy-of-georgia",
  "/robots.txt",
  "/sitemap.xml",
];
const seen = new Set();
const pages = [];
while (queue.length && seen.size < 100) {
  const path = queue.shift();
  if (seen.has(path)) continue;
  seen.add(path);
  try {
    const r = await fetch(base + path, { signal: AbortSignal.timeout(25000) });
    const html = await r.text();
    const $ = load(html);
    const links = $("a[href]")
      .map((_, a) => ({
        text: $(a).text().trim().replace(/\s+/g, " "),
        url: new URL($(a).attr("href"), base).href,
      }))
      .get();
    const images = $("img")
      .map((_, a) => ({
        alt: $(a).attr("alt") || "",
        src: $(a).attr("src") || $(a).attr("data-src"),
      }))
      .get();
    const xml = [...html.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    for (const u of [...links.map((l) => l.url), ...xml]) {
      try {
        const v = new URL(u);
        if (
          v.origin === base &&
          !v.pathname.includes("/_") &&
          !v.pathname.includes("/members/") &&
          !v.search &&
          !seen.has(v.pathname)
        )
          queue.push(v.pathname);
      } catch {}
    }
    $("script,style,noscript,svg").remove();
    const content = $("body").text().replace(/\s+/g, " ").trim();
    const page = {
      url: base + path,
      status: r.status,
      title: $("title").text(),
      headings: $("h1,h2,h3")
        .map((_, a) => $(a).text())
        .get(),
      links,
      images,
      content,
      xml,
    };
    pages.push(page);
    await writeFile(
      "docs/research/" +
        (path === "/" ? "home" : path.slice(1).replaceAll("/", "_")) +
        ".json",
      JSON.stringify(page, null, 2),
    );
    console.log(r.status, path, links.length);
  } catch (e) {
    pages.push({ url: base + path, error: e.message });
    console.log("FAILED", path, e.message);
  }
}
await writeFile("docs/research/inventory.json", JSON.stringify(pages, null, 2));
const assets = pages.flatMap((p) =>
  (p.images || []).map((a) => ({ ...a, page: p.url })),
);
await writeFile("docs/research/assets.json", JSON.stringify(assets, null, 2));
console.log(
  "Inventoried",
  pages.length,
  "pages and",
  assets.length,
  "image references. No authenticated access.",
);
