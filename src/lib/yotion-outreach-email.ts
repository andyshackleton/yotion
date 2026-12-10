import "server-only";
import { db } from "./yotion-db";

export type EmailEvidence = {
  email: string;
  companyNumber: string;
  emailSource: string;
  companySource: string;
};
export type EmailVerification = EmailEvidence & { companyName: string; school: string };
export type OutreachEmailStatus = { label: string; detail: string; blocked?: boolean };
export type CompanyCheck = { kind: "active"; name: string } | { kind: "unverified" } | { kind: "unavailable" };

const register = "https://find-and-update.company-information.service.gov.uk/company/";
export const companyRegisterUrl = (number: string) => register + encodeURIComponent(number);
const companyNumberPattern = /^(?:\d{8}|[A-Z]{2}\d{6})$/;
export const validOutreachEmail = (email: string) => email.length <= 254 && /^[^\s@<>,;]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email);

function sourceUrl(value: string) {
  if (!value || value.length > 1000) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port ? url.href : "";
  } catch {
    return "";
  }
}

export function readEmailEvidence(read: (key: keyof EmailEvidence) => unknown): EmailEvidence {
  const field = (key: keyof EmailEvidence) => {
    const value = read(key);
    return typeof value === "string" ? value.trim() : "";
  };
  const email = field("email").toLowerCase();
  const companyNumber = field("companyNumber").toUpperCase();
  return {
    email: validOutreachEmail(email) ? email : "",
    companyNumber: companyNumberPattern.test(companyNumber) ? companyNumber : "",
    emailSource: sourceUrl(field("emailSource")),
    companySource: sourceUrl(field("companySource")),
  };
}

export function hasBusinessDomain(evidence: EmailEvidence) {
  if (!evidence.email || !evidence.emailSource || !evidence.companySource) return false;
  const host = (value: string) => new URL(value).hostname.replace(/^www\./, "");
  return host(evidence.emailSource) === evidence.email.split("@")[1] &&
    host(evidence.emailSource) === host(evidence.companySource);
}

function htmlText(value: string) {
  return value.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").trim().replace(/\s+/g, " ");
}

export async function checkCompany(number: string): Promise<CompanyCheck> {
  if (!companyNumberPattern.test(number)) return { kind: "unverified" };
  const apiKey = process.env.COMPANIES_HOUSE_API_KEY;
  const options = { cache: "no-store" as const, redirect: "error" as const, signal: AbortSignal.timeout(7000) };
  try {
    if (apiKey) {
      const response = await fetch("https://api.company-information.service.gov.uk/company/" + number, {
        ...options, headers: { Authorization: "Basic " + Buffer.from(apiKey + ":").toString("base64") },
      });
      if (response.status === 404) return { kind: "unverified" };
      if (!response.ok) return { kind: "unavailable" };
      const company = await response.json();
      return company.company_number === number && company.company_status === "active" &&
        ["ltd", "plc", "llp", "private-limited-guarant-nsc", "private-limited-guarant-nsc-limited-exemption", "private-limited-shares-section-30-exemption"].includes(company.type) &&
        typeof company.company_name === "string" && company.company_name.trim()
        ? { kind: "active", name: company.company_name.trim() } : { kind: "unverified" };
    }
    const response = await fetch(companyRegisterUrl(number), options);
    if (response.status === 404) return { kind: "unverified" };
    if (!response.ok) return { kind: "unavailable" };
    const html = await response.text();
    // The Companies House public register provides these fields when an API key is unavailable.
    const name = htmlText(html.match(/<div class="company-name-row"[^>]*>\s*<h1[^>]*>([^<]+)<\/h1>/i)?.[1] ?? "");
    const listedNumber = htmlText(html.match(/<p id="company-number"[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "");
    const status = htmlText(html.match(/<dd[^>]* id="company-status"[^>]*>([\s\S]*?)<\/dd>/i)?.[1] ?? "");
    const type = htmlText(html.match(/<span[^>]* id="company-type-value"[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? "");
    if (!name || !listedNumber || !status || !type) return { kind: "unavailable" };
    return listedNumber === "Company number " + number && status === "Active" &&
      ["private limited company", "public limited company", "limited liability partnership",
        "private limited company by guarantee without share capital",
        "private limited company by guarantee without share capital use of 'limited' exemption"].includes(type.toLowerCase())
      ? { kind: "active", name } : { kind: "unverified" };
  } catch {
    return { kind: "unavailable" };
  }
}

export async function isOutreachSuppressed(school: string, evidence: EmailEvidence, id?: string): Promise<boolean> {
  const { data, error } = await db().rpc("yotion_admin_outreach_email_suppressed", {
    p_school: school, p_email: evidence.email, p_company_number: evidence.companyNumber, p_id: id ?? null,
  });
  if (error || typeof data !== "boolean") throw new Error("Do-not-contact check unavailable");
  return data;
}

export const emailNeedsVerification: OutreachEmailStatus = {
  label: "Needs verification", detail: "Confirm the email and legal entity using the business’s own website.",
};
export const emailSuppressed: OutreachEmailStatus = {
  label: "Do not contact", detail: "This recipient or business is on Yotion’s do-not-contact list.", blocked: true,
};

export async function prospectEmailStatus(school: string, evidence: EmailEvidence): Promise<OutreachEmailStatus> {
  if (await isOutreachSuppressed(school, evidence)) return emailSuppressed;
  if (!evidence.companyNumber) return emailNeedsVerification;
  const company = await checkCompany(evidence.companyNumber);
  if (company.kind === "unavailable") return { label: "Check unavailable", detail: "Companies House could not be checked." };
  if (company.kind === "unverified") return { label: "Company unverified", detail: "No active eligible company was confirmed for this number." };
  return { label: "Business email needs confirmation",
    detail: `${company.name} is active at Companies House. ${hasBusinessDomain(evidence) ? "Review the website evidence on the invitation screen." : "Find the business email and company details on its own website."}` };
}
