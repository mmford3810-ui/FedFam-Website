import fs from "node:fs";
const inventory = JSON.parse(
  fs.readFileSync("docs/research/inventory.json", "utf8"),
);
const find = (path) =>
  inventory.find((p) => p.url === "https://www.fedfam.org" + path);
const states = [
  "Alabama",
  "Arizona",
  "California",
  "Colorado",
  "Dakotas",
  "DMV",
  "Florida",
  "Georgia",
  "Hawaii",
  "Illinois",
  "International",
  "Kentucky",
  "Maryland",
  "Minnesota",
  "Mississippi",
  "Nebraska",
  "New England",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "Ohio",
  "Oklahoma",
  "Pennsylvania",
  "Puerto Rico",
  "Tennessee",
  "Texas",
  "Virginia",
  "Vermont",
  "Washington State",
  "West Virginia",
];
const groups = {
  West: [
    "Arizona",
    "California",
    "Colorado",
    "Hawaii",
    "New Mexico",
    "Washington State",
  ],
  Midwest: ["Dakotas", "Illinois", "Minnesota", "Nebraska", "Ohio"],
  Northeast: [
    "New England",
    "New Jersey",
    "New York",
    "Pennsylvania",
    "Vermont",
  ],
  South: [
    "Alabama",
    "DMV",
    "Florida",
    "Georgia",
    "Kentucky",
    "Maryland",
    "Mississippi",
    "North Carolina",
    "Oklahoma",
    "Tennessee",
    "Texas",
    "Virginia",
    "West Virginia",
  ],
  "Territories & international": ["Puerto Rico", "International"],
};
const communities = states.map((name) => ({
  name,
  designation: ["Dakotas", "DMV", "New England", "International"].includes(name)
    ? "Regional community"
    : name === "Puerto Rico"
      ? "Territorial community"
      : "State community",
  region: Object.keys(groups).find((g) => groups[g].includes(name)),
  url:
    find("/stategroups").links.find(
      (l) => l.text === name || (name === "Vermont" && l.text === "V"),
    )?.url || null,
  description: `A place for federal employees, contractors, and families connected to ${name}.`,
  verificationStatus: "source-listed",
}));
fs.writeFileSync(
  "src/content/communities.json",
  JSON.stringify(communities, null, 2),
);
const curated = [
  [
    "unemployment",
    "Find unemployment benefits in your state",
    "Unemployment",
    "CareerOneStop",
    "Start with your state’s unemployment office. Federal employees and contractors may follow different processes.",
    "careeronestop.org",
    ["Federal employees", "Federal contractors", "Families"],
    false,
  ],
  [
    "food",
    "Capital Area Food Bank",
    "Food Assistance",
    "Capital Area Food Bank",
    "Explore food assistance in the Washington, DC region. Confirm locations and current services directly.",
    "capitalareafoodbank.org",
    ["Everyone"],
    false,
  ],
  [
    "counseling",
    "Financial counseling information",
    "Financial Assistance",
    "National Foundation for Credit Counseling",
    "Questions to explore with a financial counselor when household income is disrupted. Confirm current assistance.",
    "nfcc.org",
    ["Everyone"],
    false,
  ],
  [
    "contractors",
    "Shutdown resources for contractors (2023)",
    "Federal Contractors",
    "Coalition for Government Procurement",
    "Historical contractor planning guidance from September 2023. Confirm current contract and employment guidance.",
    "thecgp.org",
    ["Federal contractors"],
    true,
  ],
  [
    "opm",
    "OPM lapse in appropriations FAQ — archived PDF",
    "Federal Benefits",
    "Office of Personnel Management",
    "A document preserved on FedFam’s original website. Its currency is unconfirmed; consult your agency for current guidance.",
    "_files",
    ["Federal employees"],
    true,
  ],
  [
    "plans",
    "Agency contingency plans",
    "Shutdown Assistance",
    "Office of Management and Budget",
    "Original FedFam link to agency contingency plans. Check the destination and consult your agency for current instructions.",
    "whitehouse.gov",
    ["Federal employees", "Federal contractors"],
    false,
  ],
  [
    "usaa",
    "USAA shutdown assistance information",
    "Financial Assistance",
    "USAA",
    "An original FedFam listing. Ask the provider about current availability, membership requirements, and terms.",
    "usaa.com",
    ["Everyone"],
    false,
  ],
  [
    "pay",
    "Pay and benefits during a shutdown (2023)",
    "Federal Benefits",
    "Government Executive",
    "Historical reporting about pay and benefits. Policies and circumstances require current confirmation.",
    "govexec.com",
    ["Federal employees"],
    true,
  ],
  [
    "banks",
    "DC-area credit union relief reporting (2023)",
    "Financial Assistance",
    "WTOP",
    "Archived reporting on credit union relief plans. These offers are not presented as active.",
    "wtop.com",
    ["Everyone"],
    true,
  ],
  [
    "businesses2023",
    "Businesses offering help (2023)",
    "Historical Resources",
    "Federal Times",
    "Historical September 2023 assistance reporting; not an active offer directory.",
    "stretching-dollars",
    ["Everyone"],
    true,
  ],
  [
    "businesses2019",
    "Business assistance during the 2018–2019 shutdown",
    "Historical Resources",
    "My Fed Benefits",
    "A historical reference for past assistance. Contact providers directly about any current support.",
    "myfedbenefitshelp.com",
    ["Everyone"],
    true,
  ],
];
const resources = curated.map(
  ([
    id,
    title,
    category,
    sourceOrganization,
    description,
    match,
    audience,
    isHistorical,
  ]) => {
    const link = find("/shutdownresources").links.find((l) =>
      l.url.includes(match),
    );
    let sourceUrl = link.url;
    if (sourceUrl.includes("safelinks"))
      sourceUrl = new URL(sourceUrl).searchParams.get("url");
    else {
      const u = new URL(sourceUrl);
      u.searchParams.delete("fbclid");
      sourceUrl = u.href;
    }
    return {
      id,
      title,
      description,
      category,
      audience,
      location: id === "food" ? "Washington, DC region" : "Nationwide",
      sourceOrganization,
      sourceUrl,
      originalFedFamUrl: "https://www.fedfam.org/shutdownresources",
      publishedDate: null,
      lastReviewedDate: null,
      verificationStatus: "source-listed",
      availabilityStatus: isHistorical ? "historical" : "confirm-with-provider",
      isHistorical,
      tags: ["shutdown", category.toLowerCase()],
    };
  },
);
const used = new Set(resources.map((r) => r.sourceUrl.split("?")[0]));
for (const l of find("/shutdownresources").links) {
  if (
    !l.text.startsWith("🔗") &&
    !l.text.includes("Resources to Help National")
  )
    continue;
  const u = new URL(l.url);
  u.searchParams.delete("fbclid");
  if (
    u.hostname === "www.fedfam.org" ||
    used.has(u.href.split("?")[0]) ||
    u.hostname.includes("safelinks") ||
    u.pathname.includes("...")
  )
    continue;
  used.add(u.href.split("?")[0]);
  resources.push({
    id: "archive-" + resources.length,
    title: l.text.replace(/^🔗\s*/, ""),
    description:
      "Preserved from FedFam’s historical shutdown reading list. This information may be outdated. Confirm current guidance with the provider.",
    category: "Historical Resources",
    audience: ["Everyone"],
    location: "Nationwide",
    sourceOrganization: u.hostname.replace(/^www\./, ""),
    sourceUrl: u.href,
    originalFedFamUrl: find("/shutdownresources").url,
    publishedDate: null,
    lastReviewedDate: null,
    verificationStatus: "source-listed",
    availabilityStatus: "historical",
    isHistorical: true,
    tags: ["shutdown", "archive"],
  });
}
resources.push(
  ...[
    {
      id: "career",
      title: "Federal career conversations",
      description:
        "Connect with peers about federal applications, new employee questions, and professional development.",
      category: "Federal Employment",
      sourceUrl: "/community",
      audience: ["Federal employees", "Federal contractors"],
    },
    {
      id: "wellness",
      title: "Wellness and peer support",
      description:
        "FedFam’s wellness pillar makes room for conversations about well-being. Peer support is not clinical care.",
      category: "Health and Wellness",
      sourceUrl: "/community#ways-to-connect",
      audience: ["Everyone"],
    },
    {
      id: "development",
      title: "FedUpward career conversations",
      description:
        "Explore strategies and conversations for navigating federal life with host Love Rutledge.",
      category: "Professional Development",
      sourceUrl: "/podcast",
      audience: ["Federal employees", "Federal contractors"],
    },
    {
      id: "local",
      title: "Find local community support",
      description:
        "Explore state and regional FedFam groups for peer connections close to home.",
      category: "Community Support",
      sourceUrl: "/stategroups",
      audience: ["Everyone"],
    },
  ].map((r) => ({
    ...r,
    location: "Nationwide",
    sourceOrganization: "FedFam",
    originalFedFamUrl: null,
    publishedDate: null,
    lastReviewedDate: null,
    verificationStatus: "proposed",
    availabilityStatus: "information",
    isHistorical: false,
    tags: ["community", "proposed pathway"],
  })),
);
fs.writeFileSync(
  "src/content/resources.json",
  JSON.stringify(resources, null, 2),
);
const allies = find("/shutdownresources").links.filter(
  (l) =>
    l.url.startsWith("https://www.fedfam.org/") &&
    ![
      "/",
      "/unemployment",
      "/newsletter-sign-up",
      "/stategroups",
      "/shop",
      "/donate",
      "/dashboard",
      "/shutdownresources",
    ].includes(new URL(l.url).pathname) &&
    !l.url.includes("_files"),
);
const archives = allies.map((l) => {
  let p = inventory.find((p) => p.url === l.url);
  return {
    path: new URL(l.url).pathname,
    name: l.text.replace(/\u200b/g, ""),
    title: p?.title,
    content: p?.content || "",
    links: (p?.links || []).filter(
      (x) =>
        !x.url.includes("fedfam.org") &&
        !x.url.includes("facebook.com") &&
        !x.url.includes("instagram.com"),
    ),
    status:
      "Historical business assistance — 2018–2019; availability unconfirmed",
  };
});
fs.writeFileSync(
  "src/content/archives.json",
  JSON.stringify(archives, null, 2),
);
const lines = [
  "# Source content inventory",
  "",
  "Read-only public research performed December 8, 2026. HTTP success does not establish functional availability or asset reuse permission. Full extracted content, links, headings, images, and sitemap entries are in `research/*.json`. No authenticated endpoints were entered.",
  "",
  "| Source | HTTP | Purpose/title | Sections | Links | Images | Replacement | Approval |",
  "|---|---|---|---|---:|---:|---|---|",
];
for (const p of inventory) {
  let path = new URL(p.url).pathname;
  let replacement = archives.some((a) => a.path === path)
    ? "/shutdownresources#historical-archive"
    : path === "/copy-of-home"
      ? "/"
      : path;
  lines.push(
    `| ${p.url} | ${p.status || p.error} | ${p.title || "XML / shell"} | ${(p.headings || []).join("; ").replaceAll("|", "/")} | ${p.links?.length || 0} | ${p.images?.length || 0} | ${replacement} | Required |`,
  );
}
lines.push(
  "",
  "## Proposed additions",
  "The four locally written pathways (career, wellness, professional development, local support) are labeled proposed in the resource data and interface. They lead to existing community/media concepts, not new endorsed third-party programs. No new relief offer has been invented.",
  "",
  "## Findings",
  "31 distinct geographic directory labels; Vermont is split across two anchors on the source. Exact original URL case and protocol preserved. Direct Facebook group access is not verified. Source footer uses Instagram fedfam2023 while homepage uses fedfam2026; newer homepage destination is retained pending stakeholder confirmation. Source phone and email match the supplied brief. Product pin price is observed $12.00; mugs observed out of stock. Venmo destination recorded only in integration documentation; demo has no live payment link.",
);
fs.writeFileSync("docs/source-content-inventory.md", lines.join("\n"));
console.log(
  communities.length,
  "communities",
  resources.length,
  "resources",
  archives.length,
  "historical state pages",
);
