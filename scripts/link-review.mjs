import fs from "node:fs";
const resources = JSON.parse(
  fs.readFileSync("src/content/resources.json", "utf8"),
);
const urls = [
  ...new Set([
    ...resources.map((r) => r.sourceUrl).filter((u) => u.startsWith("http")),
    "https://substack.com/@fedfam",
    "https://www.fedupwardcoaching.com/podcast",
    "https://open.spotify.com/show/1QSUdPb9wJPru3Y8dNt1vT",
    "https://www.iheart.com/podcast/263-fedupward-podcast-51537852/",
  ]),
];
const results = [];
for (let i = 0; i < urls.length; i += 4) {
  const group = await Promise.all(
    urls.slice(i, i + 4).map(async (url) => {
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
        const result = {
          url,
          status: r.status,
          finalUrl: r.url,
          meaning:
            "HTTP observation only; availability and currency require content review",
        };
        await r.body?.cancel();
        return result;
      } catch (e) {
        return {
          url,
          error: e.message,
          meaning:
            "Access unavailable from this environment; do not infer that the provider is unavailable",
        };
      }
    }),
  );
  results.push(...group);
}
fs.writeFileSync(
  "docs/link-review.json",
  JSON.stringify({ reviewDate: "2026-12-08", results }, null, 2),
);
console.log(
  JSON.stringify(
    results.map((r) => ({ url: r.url, status: r.status, error: r.error })),
    null,
    2,
  ),
);
