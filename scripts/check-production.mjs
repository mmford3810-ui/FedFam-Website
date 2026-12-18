import { loadEnv } from "vite";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
const wix = JSON.parse(
  fs.readFileSync(
    new URL("../src/content/wix-services.json", import.meta.url),
    "utf8",
  ),
);

export function releaseEnvironment() {
  const env = {
    ...loadEnv("production", process.cwd(), "VITE_"),
    ...process.env,
  };
  return {
    ...env,
    VITE_NEWSLETTER_SIGNUP_URL:
      env.VITE_NEWSLETTER_SIGNUP_URL || wix.newsletterSignupUrl,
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
export function productionProblems(env) {
  const problems = [];
  const origin = https(env.VITE_PUBLIC_ORIGIN);
  if (!origin || origin.pathname !== "/" || origin.search || origin.hash)
    problems.push("Set VITE_PUBLIC_ORIGIN to the canonical HTTPS domain.");
  const api = (value) =>
    typeof value === "string" && /^\/api\/[a-zA-Z0-9/_-]+$/.test(value);
  if (!(
    api(env.VITE_NEWSLETTER_ENDPOINT) || https(env.VITE_NEWSLETTER_SIGNUP_URL)
  ))
    problems.push("Connect a real newsletter API or hosted signup page.");
  for (const [key, label, loop] of [
    ["VITE_SHOP_URL", "official shop", "/shop"],
    ["VITE_MEMBER_LOGIN_URL", "member login", "/dashboard"],
  ]) {
    const url = https(env[key]);
    if (
      !url ||
      (origin &&
        url.origin === origin.origin &&
        url.pathname.replace(/\/$/, "") === loop)
    )
      problems.push(
        "Set a verified HTTPS " + label + " destination (" + key + ").",
      );
  }
  const signup = https(env.VITE_NEWSLETTER_SIGNUP_URL);
  if (
    signup &&
    origin &&
    signup.origin === origin.origin &&
    signup.pathname.replace(/\/$/, "") === "/newsletter-sign-up"
  )
    problems.push(
      "The newsletter signup URL must not point back to this signup page.",
    );
  if (env.VITE_DONATIONS_ENABLED === "true" && !api(env.VITE_DONATION_ENDPOINT))
    problems.push("Connect the Stripe checkout API before enabling donations.");
  if (
    env.VITE_DONATIONS_ENABLED !== "false" &&
    env.VITE_DONATIONS_ENABLED !== "true"
  )
    problems.push(
      "Set VITE_DONATIONS_ENABLED explicitly to false (deferred) or true (connected).",
    );
  if (env.VITE_DONATION_URL) {
    const donation = https(env.VITE_DONATION_URL);
    if (
      !donation ||
      (origin &&
        donation.origin === origin.origin &&
        donation.pathname.replace(/\/$/, "") === "/donate")
    )
      problems.push(
        "Set VITE_DONATION_URL to a real HTTPS Wix donation service, not this website's donate page.",
      );
  }
  const unsafeKeys = Object.keys(env).filter(
    (key) =>
      key.startsWith("VITE_") &&
      /SECRET|PASSWORD|PRIVATE_KEY|API_KEY|ACCESS_TOKEN/.test(key) &&
      env[key],
  );
  if (unsafeKeys.length)
    problems.push(
      "Remove secrets from public VITE_ variables: " + unsafeKeys.join(", "),
    );
  return problems;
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
      "Production configuration passed. Provider operation and migration still require end-to-end verification.",
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

export function productionBuildProblems(env) {
  const problems = [];
  const origin = https(env.VITE_PUBLIC_ORIGIN);
  if (!origin || origin.pathname !== "/" || origin.search || origin.hash)
    problems.push("Set VITE_PUBLIC_ORIGIN to the canonical HTTPS domain.");
  const api = (value) =>
    typeof value === "string" &&
    /^\/api\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(value);
  for (const key of [
    "VITE_NEWSLETTER_SIGNUP_URL",
    "VITE_SHOP_URL",
    "VITE_MEMBER_LOGIN_URL",
    "VITE_DONATION_URL",
  ])
    if (env[key] && !https(env[key]))
      problems.push("Use a valid public HTTPS destination for " + key + ".");
  for (const key of ["VITE_NEWSLETTER_ENDPOINT", "VITE_DONATION_ENDPOINT"])
    if (env[key] && !api(env[key]))
      problems.push("Use a same-origin /api/... path for " + key + ".");
  if (!["true", "false"].includes(env.VITE_DONATIONS_ENABLED))
    problems.push(
      "Set VITE_DONATIONS_ENABLED explicitly to false (deferred) or true (connected).",
    );
  if (env.VITE_DONATIONS_ENABLED === "true" && !api(env.VITE_DONATION_ENDPOINT))
    problems.push("Connect the Stripe checkout API before enabling donations.");
  const strict = productionProblems(env);
  for (const problem of strict)
    if (
      /must not point back|Remove secrets|Set VITE_DONATION_URL/.test(problem)
    )
      problems.push(problem);
  for (const [key, pathname] of [
    ["VITE_SHOP_URL", "/shop"],
    ["VITE_MEMBER_LOGIN_URL", "/dashboard"],
  ]) {
    const url = https(env[key]);
    if (
      url &&
      origin &&
      url.origin === origin.origin &&
      url.pathname.replace(/\/$/, "") === pathname
    )
      problems.push(
        "The " +
          key +
          " destination must not point back to this website's own page.",
      );
  }
  return [...new Set(problems)];
}
export function requireProductionBuildConfiguration(env) {
  const problems = productionBuildProblems(env);
  if (problems.length)
    throw Error(
      "Production build configuration is invalid:\n- " + problems.join("\n- "),
    );
}
