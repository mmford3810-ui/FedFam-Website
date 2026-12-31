import { it, expect } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

it("keeps ignored credentials private, flags tracked private paths, and scans deployed output with redacted findings", async () => {
  const directory = await fs.mkdtemp(
    path.join(tmpdir(), "fedfam-secret-scan-"),
  );
  const git = (args: string[]) =>
    execFileSync(
      "git",
      ["-c", "safe.directory=" + directory.replaceAll("\\", "/"), ...args],
      { cwd: directory, windowsHide: true, stdio: "pipe" },
    );
  try {
    git(["init"]);
    await fs.writeFile(
      path.join(directory, ".gitignore"),
      ".env*\nprivate/\ndist/\n",
    );
    await fs.mkdir(path.join(directory, "private"));
    await fs.writeFile(
      path.join(directory, ".env.local"),
      "sk_" + "test_" + "a".repeat(32),
    );
    await fs.writeFile(
      path.join(directory, "private/notes.txt"),
      "sk_" + "test_" + "b".repeat(32),
    );
    await fs.writeFile(
      path.join(directory, "safe.ts"),
      "export const brand = 'FedFam';",
    );
    git(["add", ".gitignore", "safe.ts"]);
    await fs.writeFile(
      path.join(directory, ".env.production"),
      "must never be read",
    );
    git(["add", "-f", ".env.production"]);
    await fs.mkdir(path.join(directory, "dist"));
    await fs.writeFile(
      path.join(directory, "dist/app.js"),
      "sk_" + "test_" + "c".repeat(32),
    );
    const result = JSON.parse(
      execFileSync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          'import {scanProject} from "./scripts/scan-secrets.mjs";process.stdout.write(JSON.stringify(await scanProject({root:process.argv[1]})));',
          directory,
        ],
        { cwd: process.cwd(), encoding: "utf8", windowsHide: true },
      ),
    );
    expect(result.findings).toEqual([
      { file: ".env.production", line: 0, rule: "tracked-private-file" },
      { file: "dist/app.js", line: 1, rule: "stripe-secret" },
    ]);
    expect(JSON.stringify(result)).not.toContain("c".repeat(32));
    expect(result.workingFiles).toBe(2);
  } finally {
    if (
      path.dirname(directory) === path.resolve(tmpdir()) &&
      path.basename(directory).startsWith("fedfam-secret-scan-")
    )
      await fs.rm(directory, { recursive: true, force: true });
  }
});
