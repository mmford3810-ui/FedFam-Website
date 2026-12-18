import identity from "../content/identity.json";
import wix from "../content/wix-services.json";
import { legacyWixServices } from "./wix";

function httpsUrl(value: string | undefined) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : "";
  } catch {
    return "";
  }
}
function apiPath(value: string | undefined) {
  return value && /^\/api\/[a-zA-Z0-9/_-]+$/.test(value) ? value : "";
}
const environment =
  import.meta.env.VITE_DEPLOY_ENV === "production" ? "production" : "staging";
const legacy = legacyWixServices(
  environment,
  typeof window === "undefined" ? "" : window.location.hostname,
);
const productUrls: Partial<Record<"mug" | "pin", string>> = import.meta.env
  .VITE_SHOP_URL
  ? {}
  : legacy.productUrls || {};
export const site = {
  ...identity,
  environment,
  origin:
    httpsUrl(import.meta.env.VITE_PUBLIC_ORIGIN) ||
    new URL(identity.website).origin,
  newsletterEndpoint: apiPath(import.meta.env.VITE_NEWSLETTER_ENDPOINT),
  newsletterSignupUrl: httpsUrl(
    import.meta.env.VITE_NEWSLETTER_SIGNUP_URL || wix.newsletterSignupUrl,
  ),
  donationEndpoint: apiPath(import.meta.env.VITE_DONATION_ENDPOINT),
  checkoutOrigins: ["https://checkout.stripe.com"],
  shopUrl: httpsUrl(import.meta.env.VITE_SHOP_URL || legacy.shopUrl),
  productUrls,
  donationUrl: httpsUrl(
    import.meta.env.VITE_DONATION_URL || legacy.donationUrl,
  ),
  memberLoginUrl: httpsUrl(
    import.meta.env.VITE_MEMBER_LOGIN_URL || legacy.memberLoginUrl,
  ),
  announcement: {
    enabled: true,
    text: "Explore federal workforce shutdown assistance and financial resources.",
    href: "/unemployment",
  },
  membership: { confirmed: false, value: null as number | null },
  social: {
    facebook: "https://www.facebook.com/groups/fedfam",
    facebookPage: "https://www.facebook.com/2285419935113256",
    instagram: "https://www.instagram.com/fedfam2026",
    substack: "https://substack.com/@fedfam",
    podcast: "https://www.fedupwardcoaching.com/podcast",
  },
};
export const integrations = {
  newsletter: Boolean(site.newsletterEndpoint || site.newsletterSignupUrl),
  donations:
    import.meta.env.VITE_DONATIONS_ENABLED === "true" &&
    Boolean(site.donationEndpoint),
  commerce: Boolean(site.shopUrl),
  membership: Boolean(site.memberLoginUrl),
  analytics: false,
};
