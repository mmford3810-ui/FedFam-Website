import resourceData from "../content/resources.json";
import communityData from "../content/communities.json";
import { pages } from "../content/pages";
import type { Resource, Community } from "../content/types";
export const resources: Resource[] = resourceData as Resource[];
export const communities: Community[] = communityData as Community[];
export const categories = [
  "Shutdown Assistance",
  "Unemployment",
  "Food Assistance",
  "Financial Assistance",
  "Federal Employment",
  "Federal Contractors",
  "Federal Benefits",
  "Professional Development",
  "Health and Wellness",
  "Community Support",
  "Historical Resources",
];
export const audiences = [
  "Federal employees",
  "Federal contractors",
  "Families",
];
export function filterResources(
  query: string,
  category: string,
  audience: string,
  historical: boolean,
) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return resources.filter(
    (r) =>
      (historical || !r.isHistorical) &&
      (!category ||
        (category === "Historical Resources"
          ? r.isHistorical
          : r.category === category)) &&
      (!audience ||
        r.audience.includes(audience) ||
        r.audience.includes("Everyone")) &&
      words.every((w) =>
        [r.title, r.description, r.category, r.sourceOrganization, ...r.tags]
          .join(" ")
          .toLowerCase()
          .includes(w),
      ),
  );
}
export function filterCommunities(query: string, region: string) {
  return communities
    .filter(
      (c) =>
        (!region || c.region === region) &&
        `${c.name} ${c.description}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}
export const searchIndex = [
  ...pages
    .filter(
      (p) => !["/search", "/admin/orders", "/checkout/return"].includes(p.path),
    )
    .map((p) => ({
      title: p.title,
      description: p.description,
      href: p.path,
      category: "Page",
    })),
  ...resources.map((r) => ({
    title: r.title,
    description: r.description,
    href: `/resources?q=${encodeURIComponent(r.title)}${r.isHistorical ? "&historical=true" : ""}`,
    category: r.isHistorical ? "Historical resource" : "Resource",
    keywords: [r.category, r.sourceOrganization, ...r.tags, ...r.audience].join(
      " ",
    ),
  })),
  ...communities.map((c) => ({
    title: c.name,
    description: c.description,
    href: `/stategroups?q=${encodeURIComponent(c.name)}`,
    category: "Community",
    keywords: `${c.region} ${c.designation}`,
  })),
  {
    title: "FedFam Substack",
    description: "Updates, tools, and perspectives from the FedFam community.",
    href: "/news",
    category: "Media",
  },
  {
    title: "Love Rutledge",
    description:
      "Host of the FedUpward Podcast. Don’t Get Fedup. Get FedUpward!",
    href: "/podcast",
    category: "Media",
  },
];
export function searchSite(query: string) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return words.length
    ? searchIndex.filter((i) =>
        words.every((w) =>
          `${i.title} ${i.description} ${i.category} ${"keywords" in i ? i.keywords : ""}`
            .toLowerCase()
            .includes(w),
        ),
      )
    : [];
}
