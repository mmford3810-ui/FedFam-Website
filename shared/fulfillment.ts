export interface FulfillmentContact {
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  shipping_json: string | null;
}
export function fulfillmentIssues(order: FulfillmentContact): string[] {
  const issues: string[] = [];
  if (!order.customer_name?.trim()) issues.push("delivery name");
  if (
    !order.customer_email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.customer_email)
  )
    issues.push("email");
  const digits = order.customer_phone?.replace(/\D/g, "") || "";
  if (digits.length < 7 || digits.length > 15) issues.push("phone number");
  try {
    const address: unknown = JSON.parse(order.shipping_json || "null");
    if (!address || typeof address !== "object" || Array.isArray(address))
      throw Error();
    const a = address as Record<string, unknown>;
    // Stripe validates each country's address fields; do not impose US-only rules internationally.
    if (
      typeof a.line1 !== "string" ||
      !a.line1.trim() ||
      typeof a.country !== "string" ||
      !/^([A-Z]{2})$/.test(a.country)
    )
      throw Error();
  } catch {
    issues.push("delivery address");
  }
  return issues;
}
