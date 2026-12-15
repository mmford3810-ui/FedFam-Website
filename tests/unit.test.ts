import { describe, it, expect, vi, afterEach } from "vitest";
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
describe("production service contracts", () => {
  it.each(["", "name", "a@b", "a b@example.com"])(
    "rejects invalid email %s",
    (value) => expect(validEmail(value)).toBe(false),
  );
  it("accepts valid email", () =>
    expect(validEmail("name+news@example.com")).toBe(true));
  it.each(["", "0", "-5", "NaN", "Infinity", "2.123", "1000001", "1e3"])(
    "rejects invalid amount %s",
    (value) => expect(validAmount(value)).toBe(false),
  );
  it("accepts cents and the upper bound", () => {
    expect(validAmount("0.01")).toBe(true);
    expect(validAmount("1000000")).toBe(true);
  });
  async function configured(values: Record<string, string> = {}) {
    vi.stubEnv("VITE_NEWSLETTER_ENDPOINT", "");
    vi.stubEnv("VITE_NEWSLETTER_SIGNUP_URL", "");
    vi.stubEnv("VITE_DONATIONS_ENABLED", "false");
    vi.stubEnv("VITE_DONATION_ENDPOINT", "");
    for (const [key, value] of Object.entries(values)) vi.stubEnv(key, value);
    vi.resetModules();
    return import("../src/services/adapters");
  }
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  it("does not send data or invent success when no provider is connected", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const services = await configured();
    await expect(
      services.newsletter.subscribe("person@example.com", true),
    ).rejects.toThrow("unavailable");
    await expect(
      services.donations.startCheckout({ amount: 50, frequency: "One time" }),
    ).rejects.toThrow("unavailable");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("requires consent before making a newsletter request", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const services = await configured({
      VITE_NEWSLETTER_ENDPOINT: "/api/newsletter",
    });
    await expect(
      services.newsletter.subscribe("person@example.com", false),
    ).rejects.toThrow("agree");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("reports only the subscription status confirmed by the server", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "pending" }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "subscribed" }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "ok" }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetcher);
    const services = await configured({
      VITE_NEWSLETTER_ENDPOINT: "/api/newsletter",
    });
    await expect(
      services.newsletter.subscribe("person@example.com", true),
    ).resolves.toEqual({
      message: "Please check your inbox and confirm your subscription.",
    });
    const body = JSON.parse(fetcher.mock.calls[0][1].body);
    expect(body).toEqual({
      email: "person@example.com",
      consent: true,
      consentVersion: "newsletter-v1",
    });
    await expect(
      services.newsletter.subscribe("person@example.com", true),
    ).resolves.toEqual({
      message: expect.stringContaining("You are subscribed"),
    });
    await expect(
      services.newsletter.subscribe("person@example.com", true),
    ).rejects.toThrow("could not confirm");
  });
  it("handles provider outages and rate limits without claiming subscription", async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(Error("offline"))
      .mockResolvedValueOnce(new Response("", { status: 429 }))
      .mockResolvedValueOnce(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetcher);
    const services = await configured({
      VITE_NEWSLETTER_ENDPOINT: "/api/newsletter",
    });
    await expect(
      services.newsletter.subscribe("person@example.com", true),
    ).rejects.toThrow("could not connect");
    await expect(
      services.newsletter.subscribe("person@example.com", true),
    ).rejects.toThrow("wait a moment");
    await expect(
      services.newsletter.subscribe("person@example.com", true),
    ).rejects.toThrow("could not complete");
  });
  it("accepts only Stripe checkout destinations and gives each request an idempotency key", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ url: "https://malicious.example/pay" }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            url: "https://checkout.stripe.com/c/pay/contract-fixture",
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", fetcher);
    const services = await configured({
      VITE_DONATIONS_ENABLED: "true",
      VITE_DONATION_ENDPOINT: "/api/donations",
    });
    await expect(
      services.donations.startCheckout({ amount: 50, frequency: "Monthly" }),
    ).rejects.toThrow("could not open checkout");
    await expect(
      services.donations.startCheckout({ amount: 50, frequency: "Monthly" }),
    ).resolves.toEqual({
      url: "https://checkout.stripe.com/c/pay/contract-fixture",
    });
    expect(JSON.parse(fetcher.mock.calls[1][1].body)).toMatchObject({
      amount: 50,
      frequency: "Monthly",
      idempotencyKey: expect.any(String),
    });
  });
  it("keeps unavailable historical records labeled as historical", () => {
    const unavailable = resources.filter((r) => r.linkStatus === "unavailable");
    expect(unavailable).toHaveLength(2);
    expect(
      unavailable.every(
        (r) =>
          r.isHistorical &&
          r.verificationStatus === "needs-review" &&
          r.originalFedFamUrl,
      ),
    ).toBe(true);
  });
});
