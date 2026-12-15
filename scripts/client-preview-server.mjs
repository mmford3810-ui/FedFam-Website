import http from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import {
  dirname,
  resolve,
  relative,
  isAbsolute,
  extname,
  join,
} from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "site");
const portFlag = process.argv.indexOf("--port");
const port = portFlag >= 0 ? Number(process.argv[portFlag + 1]) : 5174;
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  console.error("Choose a port from 1024 to 65535.");
  process.exit(1);
}
if (!existsSync(join(root, "index.html"))) {
  console.error(
    "The site folder is missing. Extract the entire ZIP before starting.",
  );
  process.exit(1);
}
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};
const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'self' https://www.facebook.com; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
  );
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405, { Allow: "GET, HEAD" });
    res.end("This preview does not accept submissions.");
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(req.url, "http://127.0.0.1").pathname,
    );
  } catch {
    res.writeHead(400);
    res.end("Invalid address.");
    return;
  }
  let file = resolve(root, "." + pathname);
  const rel = relative(root, file);
  if (
    pathname.includes("\0") ||
    rel.startsWith("..") ||
    isAbsolute(rel) ||
    pathname.split("/").some((part) => part.startsWith("."))
  ) {
    res.writeHead(403);
    res.end("Not available.");
    return;
  }
  try {
    let info = await stat(file).catch(() => null);
    if (info?.isDirectory()) {
      file = join(file, "index.html");
      info = await stat(file).catch(() => null);
    }
    if (!info?.isFile()) {
      if (extname(pathname)) {
        res.writeHead(404);
        res.end("File not found.");
        return;
      }
      file = join(root, "index.html");
      info = await stat(file);
    }
    res.writeHead(200, {
      "Content-Type": mime[extname(file)] || "application/octet-stream",
      "Content-Length": info.size,
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    const stream = createReadStream(file);
    stream.on("error", () => res.destroy());
    stream.pipe(res);
  } catch {
    res.writeHead(500);
    res.end("The preview could not read that file.");
  }
});
server.on("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? `Port ${port} is already in use. Close the other preview, or run: node preview.mjs --port ${port + 1}`
      : error.message,
  );
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () => {
  console.log(
    `\nFedFam client preview is ready.\n\nOpen: http://127.0.0.1:${port}/\n\nKeep this window open while reviewing.\nPress Ctrl+C to stop.\n`,
  );
});
