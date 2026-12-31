import { describe, it, expect } from "vitest";
import {
  filterResources,
  filterCommunities,
  resources,
  communities,
  searchSite,
} from "../src/lib/search";
import { validEmail, validAmount } from "../src/services/adapters";
describe("content integrity and discovery", () => {
  it("preserves the 31 source-listed directory entries with exact destinations", () => {
    expect(communities).toHaveLength(31);
    expect(
      communities.every(
        (community) =>
          !community.url || new URL(community.url).protocol === "https:",
      ),
    ).toBe(true);
    expect(new Set(communities.map((c) => c.name)).size).toBe(31);
    expect(communities.find((c) => c.name === "DMV")?.url).toBe(
      "https://www.facebook.com/groups/fedfamDMV",
    );
    expect(communities.find((c) => c.name === "Vermont")?.url).toBe(
      "https://www.facebook.com/groups/fedfamVermont",
    );
  });
  it("separates historical resources and does not invent dates", () => {
    expect(
      filterResources("", "", "", false).every((r) => !r.isHistorical),
    ).toBe(true);
    expect(
      filterResources("", "Historical Resources", "", true).every(
        (r) => r.isHistorical,
      ),
    ).toBe(true);
    expect(
      resources.every(
        (r) => r.lastReviewedDate === null && r.publishedDate === null,
      ),
    ).toBe(true);
  });
  it("combines keywords, categories, and audiences", () => {
    expect(
      filterResources(
        "benefits",
        "Unemployment",
        "Federal employees",
        false,
      ).map((r) => r.id),
    ).toContain("unemployment");
    expect(
      filterResources("unemployment", "Financial Assistance", "", false),
    ).toHaveLength(0);
  });
  it("supports geographic filters and empty results", () => {
    expect(filterCommunities("virginia", "South")).toHaveLength(2);
    expect(filterCommunities("Virginia", "West")).toHaveLength(0);
    expect(filterResources("no-such-resource", "", "", true)).toHaveLength(0);
  });
  it("searches pages, media, resources, and communities", () => {
    expect(
      searchSite("Love Rutledge").some((r) => r.category === "Media"),
    ).toBe(true);
    expect(searchSite("Virginia").some((r) => r.category === "Community")).toBe(
      true,
    );
    expect(
      searchSite("unemployment").some((r) => r.category === "Resource"),
    ).toBe(true);
    expect(searchSite("")).toHaveLength(0);
    expect(
      searchSite("Federal Benefits").some(
        (r) => r.category === "Historical resource",
      ),
    ).toBe(true);
    expect(searchSite("Midwest").some((r) => r.category === "Community")).toBe(
      true,
    );
  });
});
describe("checkout validation", () => {
  it.each(["", "name", "a@b", "a b@example.com"])(
    "rejects invalid email %s",
    (value) => expect(validEmail(value)).toBe(false),
  );
  it("accepts receipt emails", () =>
    expect(validEmail("name+order@example.com")).toBe(true));
  it.each(["", "0", "-5", "NaN", "Infinity", "5.123", "1001", "1e3", "4.99"])(
    "rejects invalid donation %s",
    (value) => expect(validAmount(value)).toBe(false),
  );
  it("accepts the donation bounds and cents", () => {
    expect(validAmount("5")).toBe(true);
    expect(validAmount("25.50")).toBe(true);
    expect(validAmount("1000")).toBe(true);
  });
});
