import { buildSite } from "./build.mjs";
import { releaseEnvironment } from "./check-production.mjs";
buildSite({ ...releaseEnvironment(), VITE_DEPLOY_ENV: "production" });
