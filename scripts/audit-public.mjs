import fs from "node:fs/promises";
import path from "node:path";
const markers =
  /\b(?:demo|demonstration|stakeholder|simulated signup|simulated donation|draft privacy|draft accessibility|proposed pathway|catalog preview|pending approval)\b/i;
const findings = [];
async function walk(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(file);
    else if (/\.(?:html|js|css|json|txt|xml)$/.test(entry.name)) {
      const content = await fs.readFile(file, "utf8");
      const match = content.match(markers);
      if (match) findings.push(file + ": " + match[0]);
    }
  }
}
await walk("dist");
if (findings.length) {
  console.error(
    "Review-only material remains in the public build:\n" + findings.join("\n"),
  );
  process.exitCode = 1;
} else console.log("Public build audit passed: no review-only markers found.");
