import { describe, expect, it } from "vitest";
import { legacyWixServices } from "../src/config/wix";

describe("existing Wix service links during the website transition", () => {
  it("keeps only the existing member link during the transition", () => {
    expect(legacyWixServices("staging", "localhost")).toEqual({
      memberLoginUrl: "https://www.fedfam.org/dashboard",
    });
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
  it("preserves existing member access on independent production hosts", () => {
    expect(
      legacyWixServices("production", "fedfam-website.mmford3810.workers.dev"),
    ).toEqual({ memberLoginUrl: "https://www.fedfam.org/dashboard" });
    expect(legacyWixServices("production", "www.fedfam.org")).toEqual({});
  });
});
