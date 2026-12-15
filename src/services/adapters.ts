import { integrations, site } from "../config/site";

export interface DonationSelection {
  amount: number;
  frequency: "One time" | "Monthly" | "Yearly";
}
export function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}
export function validAmount(value: string) {
  return (
    /^\d+(\.\d{1,2})?$/.test(value) &&
    Number(value) > 0 &&
    Number(value) <= 1000000
  );
}
async function post(endpoint: string, body: object) {
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "same-origin",
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify(body),
    });
  } catch {
    throw Error("We could not connect. Please try again or contact FedFam.");
  }
  if (!response.ok) {
    throw Error(
      response.status === 429
        ? "Please wait a moment before trying again."
        : "We could not complete your request. Please try again or contact FedFam.",
    );
  }
  try {
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || Array.isArray(data))
      throw Error("Invalid response");
    return data as Record<string, unknown>;
  } catch {
    throw Error(
      "We could not confirm your request. Please contact FedFam before trying again.",
    );
  }
}
export const newsletter = {
  async subscribe(
    email: string,
    consent: boolean,
  ): Promise<{ message: string }> {
    if (!validEmail(email) || !consent)
      throw Error("Enter a valid email and agree to receive the newsletter.");
    if (!site.newsletterEndpoint)
      throw Error(
        "Newsletter signup is temporarily unavailable. Please contact FedFam.",
      );
    const result = await post(site.newsletterEndpoint, {
      email: email.trim(),
      consent: true,
      consentVersion: "newsletter-v1",
    });
    if (result.status === "pending")
      return {
        message: "Please check your inbox and confirm your subscription.",
      };
    if (result.status === "subscribed")
      return {
        message:
          "You are subscribed to the FedFam newsletter. You can unsubscribe at any time.",
      };
    throw Error(
      "We could not confirm your subscription. Please contact FedFam.",
    );
  },
};
export const donations = {
  async startCheckout(selection: DonationSelection): Promise<{ url: string }> {
    if (
      !validAmount(String(selection.amount)) ||
      !["One time", "Monthly", "Yearly"].includes(selection.frequency)
    )
      throw Error("Enter a valid amount and frequency.");
    if (!integrations.donations)
      throw Error("Online donations are currently unavailable.");
    const result = await post(site.donationEndpoint, {
      ...selection,
      idempotencyKey: crypto.randomUUID(),
    });
    if (typeof result.url !== "string")
      throw Error("We could not open checkout. Please contact FedFam.");
    const url = new URL(result.url);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      !site.checkoutOrigins.includes(url.origin)
    )
      throw Error("We could not open checkout. Please contact FedFam.");
    return { url: url.href };
  },
};
