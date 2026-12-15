import fs from "node:fs";
import { load } from "cheerio";
const archives = JSON.parse(
  fs.readFileSync("src/content/archives.json", "utf8"),
);
for (const a of archives) {
  try {
    const r = await fetch("https://www.fedfam.org" + a.path, {
      signal: AbortSignal.timeout(20000),
    });
    const $ = load(await r.text());
    const root = $("#SITE_PAGES");
    a.entries = (root.length ? root : $("main"))
      .find("p,li")
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get()
      .filter(
        (s) =>
          s.length > 3 &&
          s !== a.name &&
          !s.startsWith("Home") &&
          !s.startsWith("FedFam operates"),
      );
    console.log(a.name, a.entries.length);
  } catch (e) {
    a.entries = [];
    console.log(a.name, e.message);
  }
}
fs.writeFileSync(
  "src/content/archives.json",
  JSON.stringify(archives, null, 2),
);
