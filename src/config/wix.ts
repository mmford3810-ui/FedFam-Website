import wix from "../content/wix-services.json";

// Original-site links work while reviewing on a separate hostname.
// Production needs dedicated Wix service addresses before the domain moves.
export function legacyWixServices(
  environment: string,
  hostname: string,
): Partial<typeof wix.previewServices> {
  const normalized = hostname
    .toLowerCase()
    .replace(/\.$/, "")
    .replace(/^www\./, "");
  const original = new URL(wix.originalWebsiteOrigin).hostname.replace(
    /^www\./,
    "",
  );
  if (environment !== "staging" || !hostname || normalized === original)
    return {};
  return wix.previewServices;
}
