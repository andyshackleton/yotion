import "server-only";
import { db } from "./yotion-db";
import { demoOrigin, DEMO_HOST } from "./yotion-demo-url";
import { initialiseDemonstration } from "./yotion-demonstration-content-profile";
import { sharedDrivingSchoolImages } from "./yotion-shared-school-media";
import { BRAND_COLOURS, type BrandColour, type WebsiteConfig } from "./yotion-website-config";
import { paidOrderPreparationInput } from "./yotion-website-preparation-input";
import { readEmailEvidence, type EmailEvidence } from "./yotion-outreach-email";
import { standardWebsiteFaq, FAQ_HEADING } from "./yotion-website-faq";

export const outreachIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const transmissions = ["manual", "automatic", "both"] as const;
export type OutreachBrief = {
  school: string;
  instructor: string;
  colour: BrandColour;
  transmission: typeof transmissions[number];
  manualPrice: string;
  automaticPrice: string;
  showPrices: boolean;
  emailEvidence?: EmailEvidence;
  businessId?: string;
};
export const emptyOutreachBrief: OutreachBrief = {
  school: "", instructor: "", colour: "green", transmission: "manual",
  manualPrice: "", automaticPrice: "", showPrices: false,
};

export function readOutreachBrief(form: FormData) {
  const field = (name: string) => String(form.get(name) ?? "").trim();
  const colour = BRAND_COLOURS.find(option => option === field("colour"));
  const transmission = transmissions.find(option => option === field("transmission"));
  const showPrices = form.get("showPrices") === "1";
  const brief: OutreachBrief = {
    businessId: outreachIdPattern.test(field("businessId")) ? field("businessId") : undefined,
    school: field("school"), instructor: field("instructor"), colour: colour ?? "green",
    transmission: transmission ?? "manual", showPrices,
    manualPrice: showPrices && transmission !== "automatic" ? field("manualPrice") : "",
    emailEvidence: readEmailEvidence(key => form.get(key)),
    automaticPrice: showPrices && transmission !== "manual" ? field("automaticPrice") : "",
  };
  const errors: Partial<Record<keyof OutreachBrief, string>> = {};
  if (!brief.school || brief.school.length > 120) errors.school = "Enter a school name of up to 120 characters.";
  if (brief.instructor.length > 120) errors.instructor = "Enter an instructor name of up to 120 characters.";
  if (field("colour") && !colour) errors.colour = "Choose a colour from the list.";
  if (!transmission) errors.transmission = "Choose manual, automatic or both.";
  for (const key of ["manualPrice", "automaticPrice"] as const) {
    const value = brief[key];
    if (value && (!/^\d{1,3}(?:\.\d{1,2})?$/.test(value) || Number(value) <= 0)) {
      errors[key] = "Enter an hourly price between £0.01 and £999.99.";
    }
  }
  return { brief, errors };
}

export const outreachEnquiryLabel = "Enquire about lessons";

export function outreachWebsiteConfig(brief: OutreachBrief): WebsiteConfig {
  const input = paidOrderPreparationInput({
    school: brief.school, instructor_name: brief.instructor, colour: brief.colour,
    transmission: brief.transmission, manual_hourly_price: brief.manualPrice,
    automatic_hourly_price: brief.automaticPrice,
  });
  const { config } = initialiseDemonstration(input);
  config.announcement = "Private website demo prepared by Yotion";
  config.hero.imageUrl = sharedDrivingSchoolImages.hero.url;
  config.hero.primaryCtaLabel = outreachEnquiryLabel;
  config.instructor.photoUrl = sharedDrivingSchoolImages.instructor.url;
  config.reviews.items = [];
  config.teachingAreas.workingHours = null;
  config.teachingAreas.workingHoursIllustrative = false;
  config.faq = { heading: FAQ_HEADING, items: standardWebsiteFaq(input) };
  config.assistant = { enabled: false };
  config.contact.heading = "Ask about driving lessons";
  config.contact.description = "This is where learners could send an enquiry on a live website.";
  return config;
}

export async function getOutreach(id: string) {
  const { data, error } = await db().rpc("yotion_admin_get_outreach", { p_id: id });
  if (error) throw error;
  return data as { brief: OutreachBrief; token: string; config: unknown; invitation_email: string | null; invitation_sent_at: string | null;
    invitation_payload: { from: string; to: string[]; reply_to: string; subject: string; text: string; html?: string; attachments?: { filename: string; content_type: string; content_id: string; content: string }[] } | null;
    first_visited_at: string | null; last_visited_at: string | null } | null;
}

export function outreachDemoLink(token: string) {
  const origin = demoOrigin();
  const prefix = new URL(origin).hostname === DEMO_HOST ? "" : "/demo";
  return origin + prefix + "/outreach/" + encodeURIComponent(token);
}


export type OutreachActivity = {
  opted_out: boolean;
  order_reference: string | null;
  questions: { email: string; message: string; created_at: string }[];
};

export async function getOutreachActivity(id: string): Promise<OutreachActivity | null> {
  const { data, error } = await db().rpc("yotion_admin_outreach_activity", { p_id: id });
  if (error) throw error;
  return data;
}

export function outreachStatus(activity: OutreachActivity | null | undefined, invitationSent: boolean) {
  if (activity?.opted_out) return "Do not contact";
  if (activity?.order_reference) return "Purchased";
  if (activity?.questions.length) return "Question received";
  return invitationSent ? "Invitation sent" : "Demo ready";
}
