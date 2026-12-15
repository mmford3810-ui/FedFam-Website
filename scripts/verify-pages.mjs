import fs from "node:fs/promises";
import path from "node:path";
import { releaseEnvironment } from "./check-production.mjs";

const env = releaseEnvironment();
const production = env.VITE_DEPLOY_ENV === "production";
const problems = [];
const files = [];
async function walk(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(file);
    else {
      const { size } = await fs.stat(file);
      files.push({ file, size });
      if (size > 25 * 1024 * 1024)
        problems.push(file + " exceeds Pages' 25 MiB asset limit.");
      if (
        /(?:^|[\\/])(?:node_modules|\.git|\.env(?:\..*)?|\.dev\.vars(?:\..*)?)(?:[\\/]|$)/.test(
          file,
        )
      )
        problems.push("Private or unnecessary file in output: " + file);
    }
  }
}
await walk("dist");
if (files.length > 20000)
  problems.push("Output exceeds the free tier's 20,000-file limit.");
const pages = JSON.parse(await fs.readFile("src/content/pages.json", "utf8"));
const archives = JSON.parse(
  await fs.readFile("src/content/archives.json", "utf8"),
);
for (const route of [...pages, ...archives]) {
  const relative =
    route.path === "/" ? "index.html" : route.path.slice(1) + "/index.html";
  if (
    !files.some(
      ({ file }) =>
        path.relative("dist", file).replaceAll("\\", "/") === relative,
    )
  )
    problems.push("Missing route HTML: " + route.path);
}
for (const required of [
  "index.html",
  "404.html",
  "_headers",
  "_redirects",
  "robots.txt",
  "sitemap.xml",
])
  if (!files.some(({ file }) => path.relative("dist", file) === required))
    problems.push("Missing output: " + required);
if (
  production &&
  files.some(({ file }) => path.basename(file) === "mobile-preview.html")
)
  problems.push("The phone-frame review page must not ship in production.");
const headers = await fs.readFile("dist/_headers", "utf8");
if (production && headers.includes("X-Robots-Tag: noindex"))
  problems.push("Production headers still disable search indexing.");
const home = await fs.readFile("dist/index.html", "utf8");
if (
  production &&
  (!home.includes('content="index,follow"') ||
    !home.includes('rel="canonical"'))
)
  problems.push("Production homepage metadata is incomplete.");
if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else {
  const total = files.reduce((sum, file) => sum + file.size, 0);
  const largest = Math.max(...files.map((file) => file.size));
  console.log(
    "Cloudflare Pages artifact passed: " +
      files.length +
      " files, " +
      (total / 1024 / 1024).toFixed(2) +
      " MiB total, largest " +
      (largest / 1024 / 1024).toFixed(2) +
      " MiB; " +
      (pages.length + archives.length) +
      " routes.",
  );
}
