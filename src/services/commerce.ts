import { useEffect, useState } from "react";
export interface Catalog {
  product: {
    id: string;
    name: string;
    price_cents: number;
    currency: string;
    stock: number;
    shipping_cents: number;
  } | null;
  checkoutReady: boolean;
  newsletterReady: boolean;
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(path, {
    ...options,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    signal: AbortSignal.timeout(25000),
  });
  const data = await response
    .json()
    .catch(() => ({
      message:
        "This service is temporarily unavailable. Please try again later.",
    }));
  if (!response.ok)
    throw Object.assign(new Error(data.message || "Please try again later."), {
      status: response.status,
    });
  return data as T;
}
export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api<Catalog>("/api/catalog")
      .then((value) => {
        if (active) setCatalog(value);
      })
      .catch(() => {
        if (active)
          setError(
            "We could not load availability. Please refresh or contact FedFam.",
          );
      });
    return () => {
      active = false;
    };
  }, []);
  return { catalog, error };
}
export function checkoutUrl(value: unknown) {
  if (typeof value !== "string")
    throw Error("We could not open checkout. Please contact FedFam.");
  const url = new URL(value);
  if (
    url.origin !== "https://checkout.stripe.com" ||
    url.username ||
    url.password
  )
    throw Error("We could not open checkout. Please contact FedFam.");
  return url.href;
}
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    cents / 100,
  );
