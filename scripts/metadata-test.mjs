import fs from "node:fs";
import assert from "node:assert/strict";
const html = fs.readFileSync("dist/index.html", "utf8");
assert.match(html, /noindex,nofollow/);
assert.doesNotMatch(html, /rel="canonical"/);
assert.match(html, /application\/ld\+json/);
assert.match(fs.readFileSync("dist/robots.txt", "utf8"), /Disallow: \//);
assert.match(
  fs.readFileSync("dist/_headers", "utf8"),
  /X-Robots-Tag: noindex, nofollow/,
);
assert.match(
  fs.readFileSync("dist/resources/index.html", "utf8"),
  /Resource center \| FedFam/,
);
assert.match(
  fs.readFileSync("dist/donate/index.html", "utf8"),
  /Support the mission \| FedFam/,
);
assert.doesNotMatch(fs.readFileSync("dist/sitemap.xml", "utf8"), /<url>/);
console.log("8 demo static-metadata assertions passed.");
