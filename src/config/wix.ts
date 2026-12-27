import wix from "../content/wix-services.json";

// Keep existing member access from an independent hostname.
// The primary-domain cutover needs a separate member service to avoid loops.
export function legacyWixServices(
  _environment: string,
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
  if (!hostname || normalized === original) return {};
  return wix.previewServices;
}
