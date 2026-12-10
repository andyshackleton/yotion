import "server-only";

import { db } from "./yotion-db";
import { checkCompany, hasBusinessDomain, readEmailEvidence } from "./yotion-outreach-email";

export type Prospect = {
  school: string;
  locality: string;
  searchArea: string;
  summary?: string;
  sources: string[];
  websiteStatus: "no-site-found" | "unknown" | "has-website";
  website?: string;
  profile?: string;
  profiles?: string[];
  phoneSource?: string;
  addressSource?: string;
  pricingSource?: string;
  phone?: string;
  email?: string;
  emailSource?: string;
  businessAddress?: string;
  teachingAreas?: string;
  lessonPricing?: string;
  transmission?: "manual" | "automatic" | "both";
  companyNumber?: string;
  companyName?: string;
  companySource?: string;
  verifiedCompanyNumber?: string;
};

export type SavedProspect = {
  id: string;
  school: string;
  locality: string;
  company_number: string | null;
  details: Prospect;
  last_found_at: string;
};

export function prospectUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 1000) return;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.port) return;
    url.hash = "";
    return url.href;
  } catch {
    return;
  }
}

export async function verifyProspectCompany(prospect: Prospect): Promise<Prospect> {
  if (!prospect.companyNumber) return prospect;
  const company = await checkCompany(prospect.companyNumber);
  if (company.kind !== "active") return prospect;
  return { ...prospect, companyName: company.name, verifiedCompanyNumber: prospect.companyNumber };
}

export async function saveProspects(prospects: Prospect[]): Promise<number> {
  const result = await db().rpc("yotion_admin_save_prospects", { p_rows: prospects });
  if (result.error || typeof result.data !== "number") throw new Error("Prospect directory write failed");
  return result.data;
}

export async function loadProspects(query: string, page: number, id: string | null = null): Promise<SavedProspect[]> {
  const result = await db().rpc("yotion_admin_find_saved_prospects", {
    p_query: query, p_offset: (page - 1) * 50, p_id: id,
  });
  if (result.error || !Array.isArray(result.data)) throw new Error("Prospect directory lookup failed");
  return result.data;
}

export function prospectEmailEvidence(row: SavedProspect) {
  const evidence = readEmailEvidence(key => key === "companyNumber" ? row.company_number ?? row.details.companyNumber : row.details[key]);
  // Directory contact details are leads. Carry only first-party evidence into invitation review.
  return hasBusinessDomain(evidence) ? evidence : undefined;
}
