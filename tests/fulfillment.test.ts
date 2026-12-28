import { describe, it, expect } from "vitest";
import { fulfillmentIssues } from "../shared/fulfillment";
const contact = {
  customer_name: "Test Customer",
  customer_email: "buyer@example.com",
  customer_phone: "+12025550123",
  shipping_json: JSON.stringify({
    line1: "1 Test Street",
    country: "US",
    city: "Testville",
    state: "VA",
    postal_code: "00000",
  }),
};
describe("required pin fulfillment details", () => {
  it("accepts complete contact and delivery data", () => {
    expect(fulfillmentIssues(contact)).toEqual([]);
  });
  it.each([
    "customer_name",
    "customer_email",
    "customer_phone",
    "shipping_json",
  ] as const)("flags missing %s", (key) => {
    expect(fulfillmentIssues({ ...contact, [key]: null })).toHaveLength(1);
  });
  it("rejects malformed contact details and incomplete street addresses", () => {
    expect(
      fulfillmentIssues({
        ...contact,
        customer_email: "not-an-email",
        customer_phone: "12",
        shipping_json: "[]",
      }),
    ).toEqual(["email", "phone number", "delivery address"]);
    expect(
      fulfillmentIssues({
        ...contact,
        shipping_json: JSON.stringify({ country: "US" }),
      }),
    ).toContain("delivery address");
  });
  it("leaves country-specific postal requirements to Stripe", () => {
    expect(
      fulfillmentIssues({
        ...contact,
        shipping_json: JSON.stringify({ line1: "1 Test Road", country: "HK" }),
      }),
    ).toEqual([]);
  });
});
