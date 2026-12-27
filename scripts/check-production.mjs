import { parse as parseJsonc } from "jsonc-parser";
import { loadEnv } from "vite";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const config = parseJsonc(
  fs.readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"),
);
export function releaseEnvironment() {
  return {
    VITE_PUBLIC_ORIGIN: config.vars.SITE_ORIGIN,
    VITE_DEPLOY_ENV: "staging",
    ...loadEnv("production", process.cwd(), "VITE_"),
    ...process.env,
  };
}
function https(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !/(^|\.)localhost$|(^|\.)example\.(com|org|net)$/.test(url.hostname)
      ? url
      : null;
  } catch {
    return null;
  }
}
export function productionBuildProblems(env) {
  const problems = [],
    origin = https(env.VITE_PUBLIC_ORIGIN);
  if (!origin || origin.pathname !== "/" || origin.search || origin.hash)
    problems.push("Set VITE_PUBLIC_ORIGIN to the canonical HTTPS domain.");
  if (env.VITE_MEMBER_LOGIN_URL) {
    const member = https(env.VITE_MEMBER_LOGIN_URL);
    if (
      !member ||
      (origin &&
        member.origin === origin.origin &&
        member.pathname.replace(/\/$/, "") === "/dashboard")
    )
      problems.push(
        "Set VITE_MEMBER_LOGIN_URL to an independent HTTPS sign-in service.",
      );
  }
  const unsafe = Object.keys(env).filter(
    (key) =>
      key.startsWith("VITE_") &&
      /SECRET|PASSWORD|PRIVATE_KEY|API_KEY|ACCESS_TOKEN/.test(key) &&
      env[key],
  );
  if (unsafe.length)
    problems.push(
      "Remove secrets from public VITE_ variables: " + unsafe.join(", "),
    );
  for (const key of [
    "VITE_NEWSLETTER_SIGNUP_URL",
    "VITE_SHOP_URL",
    "VITE_DONATION_URL",
    "VITE_NEWSLETTER_ENDPOINT",
    "VITE_DONATION_ENDPOINT",
  ]) {
    if (env[key])
      problems.push(
        "Remove obsolete " +
          key +
          "; native commerce and the embedded newsletter now use Worker routes.",
      );
  }
  return problems;
}
export function productionProblems(env) {
  const problems = productionBuildProblems(env);
  if (!env.VITE_MEMBER_LOGIN_URL)
    problems.push(
      "Set an independent member sign-in URL before moving the fedfam.org domain.",
    );
  return problems;
}
export function requireProductionBuildConfiguration(env) {
  const problems = productionBuildProblems(env);
  if (problems.length)
    throw Error(
      "Production build configuration is invalid:\n- " + problems.join("\n- "),
    );
}
export function requireProductionConfiguration(env) {
  const problems = productionProblems(env);
  if (problems.length)
    throw Error(
      "Production configuration is incomplete:\n- " + problems.join("\n- "),
    );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    requireProductionConfiguration(releaseEnvironment());
    console.log(
      "Public configuration passed. Verify Worker secrets, Stripe checkout, and webhook delivery separately.",
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
