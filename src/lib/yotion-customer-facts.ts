/** Canonical structured customer facts. Generated website copy is stored separately. */
export const workingDays = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"] as const;
export type DayOfWeek = typeof workingDays[number];
export interface DailyWorkingHours {
  day: DayOfWeek;
  isWorkingDay: boolean;
  startTime: string | null;
  endTime: string | null;
}
export type WeeklyWorkingHours = DailyWorkingHours[];
export interface LearnerReview {
  reviewerName: string;
  passedMonth: number;
  passedYear: number;
  text: string;
}
export type BrandColour = { name: string; hex: string } | { name: "Help me choose"; hex: null };
export interface CustomerFacts {
  location: string;
  businessPostcode?: string;
  workingHours: WeeklyWorkingHours | null;
  learnerReviews: LearnerReview[];
  reviewsPermission: boolean;
  brandColour: BrandColour | null;
}
export const MAX_REVIEWS = 3;
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function timeMinutes(value: unknown): number | null {
  if (typeof value !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [h,m] = value.split(":").map(Number);
  return h*60+m;
}
export function isWeeklyWorkingHours(value: unknown): value is WeeklyWorkingHours {
  return Array.isArray(value) && value.length === 7 && value.every((d,i) => {
    if (!record(d) || d.day !== workingDays[i] || typeof d.isWorkingDay !== "boolean") return false;
    if (!d.isWorkingDay) return d.startTime === null && d.endTime === null;
    const start = timeMinutes(d.startTime), end = timeMinutes(d.endTime);
    return start !== null && end !== null && end > start;
  });
}
export function isLearnerReviews(value: unknown, now = new Date()): value is LearnerReview[] {
  return Array.isArray(value) && value.length <= MAX_REVIEWS && value.every(r => {
    if (!record(r) || typeof r.reviewerName !== "string" || !r.reviewerName.trim() || r.reviewerName.length > 140 ||
      typeof r.text !== "string" || !r.text.trim() || r.text.length > 1500 ||
      typeof r.passedMonth !== "number" || !Number.isInteger(r.passedMonth) || r.passedMonth < 1 || r.passedMonth > 12 ||
      typeof r.passedYear !== "number" || !Number.isInteger(r.passedYear) || r.passedYear < 1900) return false;
    return r.passedYear < now.getFullYear() || (r.passedYear === now.getFullYear() && r.passedMonth <= now.getMonth()+1);
  });
}
export function isBrandColour(value: unknown): value is BrandColour {
  return record(value) && typeof value.name === "string" && !!value.name.trim() && value.name.length <= 80 &&
    (value.name === "Help me choose" ? value.hex === null : typeof value.hex === "string" && /^#[0-9a-f]{6}$/i.test(value.hex));
}
export function validateCustomerFacts(value: unknown): value is CustomerFacts {
  return record(value) && typeof value.location === "string" && !!value.location.trim() && value.location.length <= 140 &&
    (value.workingHours === null || isWeeklyWorkingHours(value.workingHours)) &&
    isLearnerReviews(value.learnerReviews) && typeof value.reviewsPermission === "boolean" &&
    (value.learnerReviews.length === 0 || value.reviewsPermission) &&
    (value.brandColour === null || isBrandColour(value.brandColour));
}
