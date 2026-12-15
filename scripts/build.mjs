import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import {
  releaseEnvironment,
  requireProductionBuildConfiguration,
  productionProblems,
} from "./check-production.mjs";

export function buildSite(env = releaseEnvironment()) {
  if (env.VITE_DEPLOY_ENV === "production") {
    requireProductionBuildConfiguration(env);
    const pending = productionProblems(env);
    if (pending.length) {
      console.warn(
        "Production assets can build; these service connections are still launch action items:\n- " +
          pending.join("\n- "),
      );
    }
  }
  for (const args of [
    ["node_modules/typescript/bin/tsc", "--noEmit"],
    ["node_modules/vite/bin/vite.js", "build"],
    ["scripts/metadata.mjs"],
    ["scripts/audit-public.mjs"],
    ["scripts/verify-pages.mjs"],
  ]) {
    const result = spawnSync(process.execPath, args, {
      env,
      stdio: "inherit",
      windowsHide: true,
    });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status || 1);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  buildSite();
