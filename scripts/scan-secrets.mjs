import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const rules = [
  ["private-key", /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g],
  ["stripe-secret", /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/g],
  ["stripe-webhook-secret", /\bwhsec_[A-Za-z0-9]{16,}\b/g],
  [
    "github-token",
    /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/g,
  ],
  ["aws-access-key", /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g],
  ["sendgrid-key", /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{30,}\b/g],
  ["google-api-key", /\bAIza[0-9A-Za-z_-]{35}\b/g],
  ["npm-token", /\bnpm_[A-Za-z0-9]{30,}\b/g],
  ["cloudflare-origin-key", /\bv1\.0-[a-f0-9]{100,}\b/g],
  [
    "literal-credential",
    /\b(?:api[_-]?key|client[_-]?secret|secret[_-]?key|access[_-]?token|password)["'\s]*[:=]\s*["']([A-Za-z0-9_./+=-]{16,})["']/gi,
  ],
  ["npm-auth-token", /_authToken\s*=\s*([A-Za-z0-9_.-]{16,})/g],
  ["url-credentials", /https?:\/\/[^/\s:@]+:([^/\s@]{8,})@/g],
];
export function scanText(text, file) {
  const findings = [];
  for (const [rule, pattern] of rules) {
    for (const match of text.matchAll(pattern)) {
      const value = match[1] || match[0];
      if (
        match[1] &&
        /example|placeholder|fixture|your[_-]|not-a-real|process\.env|import\.meta/i.test(
          value,
        )
      )
        continue;
      findings.push({
        file,
        line: text.slice(0, match.index).split("\n").length,
        rule,
      });
    }
  }
  return findings;
}
const textExtensions =
  /\.(?:[cm]?js|[jt]sx?|jsonc?|ya?ml|toml|md|txt|html|css|xml|svg|sh|ps1|cmd|bat|ini|cfg|conf|env|pem|key|sql)$/i;
function isText(file) {
  return (
    textExtensions.test(file) ||
    /^(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?|\.npmrc|\.gitconfig|config)$/.test(
      path.basename(file),
    )
  );
}
export async function scanProject({ history = false } = {}) {
  const root = process.cwd();
  const git = ["-c", "safe.directory=" + root.replaceAll("\\", "/")];
  const findings = [];
  let workingFiles = 0,
    historyBlobs = 0,
    skippedLargeText = 0;
  async function walk(directory) {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue;
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (
          ![
            "node_modules",
            ".git",
            ".npm-cache",
            ".cache",
            ".wrangler",
            "playwright-report",
            "test-results",
          ].includes(entry.name)
        )
          await walk(file);
      } else if (isText(file)) {
        const stat = await fs.stat(file);
        if (stat.size > 5 * 1024 * 1024) {
          skippedLargeText++;
          continue;
        }
        const data = await fs.readFile(file);
        if (data.includes(0)) continue;
        workingFiles++;
        findings.push(
          ...scanText(
            data.toString("utf8"),
            path.relative(root, file).replaceAll("\\", "/"),
          ),
        );
      }
    }
  }
  await walk(root);
  if (history) {
    const objects = execFileSync(
      "git",
      [...git, "rev-list", "--objects", "--all"],
      { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
    );
    const seen = new Set();
    for (const line of objects.trim().split("\n")) {
      const split = line.indexOf(" ");
      if (split < 0) continue;
      const oid = line.slice(0, split),
        file = line.slice(split + 1);
      if (seen.has(oid) || !isText(file)) continue;
      seen.add(oid);
      const size = Number(
        execFileSync("git", [...git, "cat-file", "-s", oid], {
          encoding: "utf8",
        }).trim(),
      );
      if (size > 5 * 1024 * 1024) {
        skippedLargeText++;
        continue;
      }
      const data = execFileSync("git", [...git, "cat-file", "-p", oid], {
        maxBuffer: 6 * 1024 * 1024,
      });
      if (data.includes(0)) continue;
      historyBlobs++;
      findings.push(
        ...scanText(
          data.toString("utf8"),
          "history/" + oid.slice(0, 12) + "/" + file,
        ),
      );
    }
    const config = await fs.readFile(".git/config", "utf8").catch(() => "");
    findings.push(...scanText(config, ".git/config"));
  }
  return {
    workingFiles,
    historyBlobs,
    skippedLargeText,
    findings,
    scope:
      "Common credential signatures and literal assignments in project text and reachable Git history; binaries and archives are not inspected.",
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const result = await scanProject({
    history: process.argv.includes("--history"),
  });
  console.log(JSON.stringify(result, null, 2));
  if (result.findings.length || result.skippedLargeText) process.exitCode = 1;
}
