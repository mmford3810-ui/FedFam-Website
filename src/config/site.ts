import identity from "../content/identity.json";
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
const environment =
  import.meta.env.VITE_DEPLOY_ENV === "production" ? "production" : "staging";
const legacy = legacyWixServices(
  environment,
  typeof window === "undefined" ? "" : window.location.hostname,
);
export const site = {
  ...identity,
  environment,
  origin:
    httpsUrl(import.meta.env.VITE_PUBLIC_ORIGIN) ||
    new URL(identity.website).origin,
  newsletterEndpoint: "",
  newsletterSignupUrl: "/newsletter-sign-up",
  donationEndpoint: "/api/donations",
  checkoutOrigins: ["https://checkout.stripe.com"],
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
  newsletter: true,
  donations: true,
  commerce: true,
  membership: Boolean(site.memberLoginUrl),
  analytics: false,
};
