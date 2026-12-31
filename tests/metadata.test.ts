import { it, expect } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

it("production metadata is indexable, preserves archives and redirects, and excludes review tools", async () => {
  const project = process.cwd();
  const directory = await fs.mkdtemp(path.join(tmpdir(), "fedfam-metadata-"));
  try {
    await fs.mkdir(path.join(directory, "src/content"), { recursive: true });
    await fs.mkdir(path.join(directory, "dist"));
    for (const name of ["identity.json", "pages.json", "archives.json"])
      await fs.copyFile(
        path.join(project, "src/content", name),
        path.join(directory, "src/content", name),
      );
    await fs.copyFile(
      path.join(project, "index.html"),
      path.join(directory, "dist/index.html"),
    );
    await fs.writeFile(
      path.join(directory, "dist/mobile-preview.html"),
      "Review wrapper fixture",
    );
    // Only known public settings are needed; provider URLs stay unset.
    execFileSync(
      process.execPath,
      [path.join(project, "scripts/metadata.mjs")],
      {
        cwd: directory,
        windowsHide: true,
        stdio: "pipe",
        env: {
          ...process.env,
          VITE_DEPLOY_ENV: "production",
          VITE_PUBLIC_ORIGIN: "https://www.fedfam.org",
          VITE_DONATIONS_ENABLED: "false",
        },
      },
    );
    const read = (file: string) =>
      fs.readFile(path.join(directory, "dist", file), "utf8");
    expect(await read("index.html")).toContain('content="index,follow"');
    expect(await read("index.html")).toContain(
      'rel="canonical" href="https://www.fedfam.org/"',
    );
    expect(await read("search/index.html")).toContain(
      'content="noindex,follow"',
    );
    expect(await read("dashboard/index.html")).toContain(
      'content="noindex,follow"',
    );
    expect(await read("404.html")).toContain("Page not found");
    expect(await read("sitemap.xml")).toContain(
      "https://www.fedfam.org/privacy",
    );
    expect(await read("sitemap.xml")).not.toContain("/dashboard");
    for (const route of ["admin/orders", "checkout/return"]) {
      expect(await read(route + "/index.html")).toContain(
        'content="noindex,follow"',
      );
      expect(await read("sitemap.xml")).not.toContain("/" + route);
    }
    expect(await read("_redirects")).toContain("/copy-of-home / 301");
    expect(await read("_headers")).toContain(
      "frame-src 'self' https://www.facebook.com",
    );
    expect(await read("_headers")).not.toContain("X-Robots-Tag: noindex");
    const headers = await read("_headers");
    expect(headers).toContain("Strict-Transport-Security: max-age=31536000");
    expect(headers).toContain("upgrade-insecure-requests");
    for (const route of ["admin", "checkout"])
      expect(headers).toContain(
        "/" +
          route +
          "/*\n  ! Cache-Control\n  Cache-Control: no-store, private\n  ! Referrer-Policy\n  Referrer-Policy: no-referrer",
      );
    await expect(read("mobile-preview.html")).rejects.toThrow();
    const archives = JSON.parse(
      await fs.readFile(
        path.join(project, "src/content/archives.json"),
        "utf8",
      ),
    );
    for (const archive of archives)
      expect(await read(archive.path.slice(1) + "/index.html")).toContain(
        'content="noindex,follow"',
      );
  } finally {
    if (
      path.dirname(directory) === path.resolve(tmpdir()) &&
      path.basename(directory).startsWith("fedfam-metadata-")
    )
      await fs.rm(directory, { recursive: true, force: true });
  }
});
