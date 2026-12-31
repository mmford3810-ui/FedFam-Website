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
// Credential files are reported by path when tracked, never opened. Ignored
// local files stay private; compiled public assets are checked separately.
export function isPrivateFile(file) {
  const normalized = file.replaceAll("\\", "/");
  const name = path.posix.basename(normalized);
  if (name.endsWith(".example")) return false;
  return (
    /^(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?|\.npmrc(?:\..*)?|credentials\.json|service[-_]?account.*\.json)$/i.test(
      name,
    ) ||
    /\.(?:pem|key|p12|pfx)$/i.test(name) ||
    /(?:^|\/)(?:private|exports|backups|\.aws|\.ssh|\.stripe|\.wrangler)(?:\/|$)/i.test(
      normalized,
    )
  );
}
export async function scanProject({
  history = false,
  root = process.cwd(),
} = {}) {
  root = path.resolve(root);
  const git = ["-c", "safe.directory=" + root.replaceAll("\\", "/")];
  const runGit = (args) =>
    execFileSync("git", [...git, ...args], {
      cwd: root,
      encoding: "utf8",
      windowsHide: true,
      maxBuffer: 16 * 1024 * 1024,
    });
  const findings = [];
  let workingFiles = 0,
    historyBlobs = 0,
    skippedLargeText = 0;
  const tracked = new Set(
    runGit(["ls-files", "--cached", "-z"]).split("\0").filter(Boolean),
  );
  const files = new Set(
    runGit(["ls-files", "--cached", "--others", "--exclude-standard", "-z"])
      .split("\0")
      .filter(Boolean),
  );
  async function scanFile(relative) {
    if (isPrivateFile(relative)) {
      if (tracked.has(relative))
        findings.push({
          file: relative,
          line: 0,
          rule: "tracked-private-file",
        });
      return;
    }
    if (!isText(relative)) return;
    const file = path.join(root, relative);
    const stat = await fs.lstat(file).catch(() => null);
    if (!stat?.isFile() || stat.isSymbolicLink()) return;
    if (stat.size > 5 * 1024 * 1024) {
      skippedLargeText++;
      return;
    }
    const data = await fs.readFile(file);
    if (data.includes(0)) return;
    workingFiles++;
    findings.push(...scanText(data.toString("utf8"), relative));
  }
  for (const file of files) await scanFile(file);
  async function walkPublic(directory) {
    for (const entry of await fs
      .readdir(directory, { withFileTypes: true })
      .catch(() => [])) {
      if (entry.isSymbolicLink()) continue;
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await walkPublic(file);
      else {
        const relative = path.relative(root, file).replaceAll("\\", "/");
        // A private-looking file in deployable output is itself a leak risk.
        if (isPrivateFile(relative))
          findings.push({
            file: relative,
            line: 0,
            rule: "public-private-file",
          });
        else if (!files.has(relative)) await scanFile(relative);
      }
    }
  }
  await walkPublic(path.join(root, "dist"));
  if (history) {
    const objects = runGit(["rev-list", "--objects", "--all"]);
    const seen = new Set();
    for (const line of objects.trim().split("\n")) {
      const split = line.indexOf(" ");
      if (split < 0) continue;
      const oid = line.slice(0, split),
        file = line.slice(split + 1);
      if (isPrivateFile(file)) {
        findings.push({
          file: "history/" + oid.slice(0, 12) + "/" + file,
          line: 0,
          rule: "tracked-private-file",
        });
        continue;
      }
      if (seen.has(oid) || !isText(file)) continue;
      seen.add(oid);
      const size = Number(runGit(["cat-file", "-s", oid]).trim());
      if (size > 5 * 1024 * 1024) {
        skippedLargeText++;
        continue;
      }
      const data = execFileSync("git", [...git, "cat-file", "-p", oid], {
        cwd: root,
        windowsHide: true,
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
    const config = await fs
      .readFile(path.join(root, ".git/config"), "utf8")
      .catch(() => "");
    findings.push(...scanText(config, ".git/config"));
  }
  return {
    workingFiles,
    historyBlobs,
    skippedLargeText,
    findings,
    scope:
      "Common credential signatures in Git-visible source, built public assets and optionally reachable Git history. Ignored local files and real credential files are not read; tracked credential paths are reported. Binaries and archives are not inspected.",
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
