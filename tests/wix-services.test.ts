import { describe, expect, it } from "vitest";
import { legacyWixServices } from "../src/config/wix";

describe("existing Wix service links during the website transition", () => {
  it("keeps the existing Wix services reachable from an independent staging host", () => {
    expect(
      legacyWixServices("staging", "fedfam-website.mmford3810.workers.dev")
        .shopUrl,
    ).toBe("https://www.fedfam.org/shop");
    expect(legacyWixServices("staging", "localhost").donationUrl).toBe(
      "https://www.fedfam.org/donate",
    );
  });
  it.each([
    "fedfam.org",
    "www.fedfam.org",
    "FEDFAM.ORG",
    "www.fedfam.org.",
    "",
  ])(
    "avoids links back to the replacement on the original hostname %s",
    (hostname) => {
      expect(legacyWixServices("staging", hostname)).toEqual({});
    },
  );
  it("requires independently configured destinations for the production domain switch", () => {
    expect(
      legacyWixServices("production", "fedfam-website.mmford3810.workers.dev"),
    ).toEqual({});
    expect(legacyWixServices("production", "localhost")).toEqual({});
  });
});
