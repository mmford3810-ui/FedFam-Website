export interface Resource {
  linkStatus?: "http-ok" | "blocked" | "unavailable";
  linkCheckedDate?: string;
  id: string;
  title: string;
  description: string;
  category: string;
  audience: string[];
  location: string;
  sourceOrganization: string;
  sourceUrl: string;
  originalFedFamUrl: string | null;
  publishedDate: string | null;
  lastReviewedDate: string | null;
  verificationStatus: "source-listed" | "proposed" | "needs-review";
  availabilityStatus: "confirm-with-provider" | "historical" | "information";
  isHistorical: boolean;
  tags: string[];
}
export interface Community {
  name: string;
  designation: string;
  region: string;
  url: string | null;
  description: string;
  verificationStatus: "source-listed" | "needs-review";
}
