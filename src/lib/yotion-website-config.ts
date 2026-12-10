import {isWeeklyWorkingHours,type WeeklyWorkingHours} from "./yotion-customer-facts";
/**
 * Yotion's reusable driving-school website configuration contract.
 * Content is managed by Yotion admins, not by instructors.
 * This is the first extraction milestone; the existing Greenlight sample remains unchanged.
 */
export type BrandColour = "green"|"blue"|"purple"|"charcoal"|"emerald"|"red"|"orange"|"amber"|"pink"|"burgundy"|"navy";
export type WebsiteStatus = "draft"|"published";
export interface WebsiteConfig {
 version: 1;
 announcement?: string;
 seo?: {title?:string;description?:string};
 footer?: {description:string;showYotionCredit?:boolean};
 branding: {schoolName:string;colour:BrandColour;customColourHex?:string;logoUrl?:string;};
 hero: {eyebrow:string;headline:string;customIntro?:boolean;assistantCtaLabel?:string;headlineAccent?:string;description:string;primaryCtaLabel:string;primaryCtaTarget:"#enquire";imageUrl?:string;imageAlt?:string;imageCaption?:string;};
 lessons: {cardLayout?:boolean;heading:string;intro:string;items:Array<{id:string;title:string;description:string;price?:string;priceNote?:string}>;};
 instructor: {heading:string;name?:string;biography:string;photoUrl?:string;photoAlt?:string;photoCaption?:string;profileNoteHeading?:string;profileNote?:string;};
 teachingAreas: {heading:string;areas:string[];schedule?:string;workingHours?:WeeklyWorkingHours|null;workingHoursIllustrative?:boolean;scheduleIntro?:string;scheduleIntroSource?:string;waitingListWelcome?:boolean;};
 reviews: {heading:string;items:Array<{id:string;quote:string;attribution:string;theme?:string;milestone?:string;passDate?:string;illustrative?:boolean;permissionConfirmed?:boolean}>;};
 faq: {heading:string;items:Array<{id:string;question:string;answer:string}>;};
 contact: {heading:string;description:string;email:string;responseTime?:string;phone?:string;whatsapp?:string;socials?:{facebook?:string;instagram?:string;youtube?:string;tiktok?:string;x?:string};};
 assistant: {enabled:boolean;displayName?:string;welcomeMessage?:string;knowledge?:Array<{id:string;topic:string;question:string;answer:string;approved:boolean}>;fallbackMessage?:string;unansweredQuestions?:string[];};
}
export const BRAND_COLOURS:readonly BrandColour[]=["green","blue","purple","charcoal","emerald","red","orange","amber","pink","burgundy","navy"];
export function starterWebsiteConfig(input:{schoolName:string;colour?:string;email:string;location?:string;transmission?:"manual"|"automatic"|"both"}):WebsiteConfig {
 const colour=BRAND_COLOURS.includes(input.colour as BrandColour)?input.colour as BrandColour:"green";
 const lessonLabel=input.transmission==="both"?"Manual and automatic":input.transmission==="manual"?"Manual":input.transmission==="automatic"?"Automatic":"Driving";
 return {
  version:1,
  branding:{schoolName:input.schoolName,colour},
  hero:{eyebrow:input.transmission?lessonLabel.toUpperCase()+" DRIVING LESSONS":"DRIVING LESSONS",headline:"Your road to feeling confident.",description:"A calm start. A clear plan. Lessons that move at your pace.",primaryCtaLabel:"Contact Us",primaryCtaTarget:"#enquire"},
  lessons:{heading:"Driving lessons",intro:input.transmission?lessonLabel+" driving lessons. Enquire to discuss availability.":"Get in touch to discuss lesson options and availability.",items:input.transmission?[{id:"starter-lesson",title:lessonLabel+" driving lessons",description:"Enquire to discuss availability."}]:[]},
  instructor:{heading:"Meet your instructor",biography:"Get in touch to talk through your experience and what you’d like to achieve."},
  teachingAreas:{heading:"Where we teach",areas:input.location?[input.location]:[]},
  reviews:{heading:"What learners say",items:[]},
  faq:{heading:"Common questions",items:[]},
  contact:{heading:"Get in touch",description:"Ask about lesson availability and next steps.",email:input.email},
  assistant:{enabled:false,knowledge:[],unansweredQuestions:[],fallbackMessage:"I don’t have a confirmed answer to that question. Please use the enquiry form to ask the instructor."}
 };
}
export function isWebsiteConfig(value:unknown):value is WebsiteConfig {
 if(!value||typeof value!=="object")return false;
 const v=value as Partial<WebsiteConfig>;
 return v.version===1&&!!v.branding&&typeof v.branding.schoolName==="string"&&BRAND_COLOURS.includes(v.branding.colour)&&!!v.hero&&typeof v.hero.headline==="string"&&!!v.lessons&&Array.isArray(v.lessons.items)&&!!v.instructor&&!!v.teachingAreas&&Array.isArray(v.teachingAreas.areas)&&!!v.reviews&&Array.isArray(v.reviews.items)&&!!v.faq&&Array.isArray(v.faq.items)&&!!v.contact&&typeof v.contact.email==="string"&&!!v.assistant&&
 (v.assistant.displayName===undefined||(typeof v.assistant.displayName==='string'&&v.assistant.displayName.length<=60))&&
 (v.announcement===undefined||(typeof v.announcement==='string'&&v.announcement.length<=240))&&
 (v.footer===undefined||(!!v.footer&&typeof v.footer.description==="string"&&v.footer.description.length<=120&&(v.footer.showYotionCredit===undefined||typeof v.footer.showYotionCredit==="boolean")))&&
 (v.branding.customColourHex===undefined||(typeof v.branding.customColourHex==="string"&&/^#[0-9a-f]{6}$/i.test(v.branding.customColourHex)))&&
 (v.teachingAreas.workingHoursIllustrative===undefined||typeof v.teachingAreas.workingHoursIllustrative==="boolean")&&
 (v.teachingAreas.workingHours==null||isWeeklyWorkingHours(v.teachingAreas.workingHours))&&
 (v.teachingAreas.scheduleIntro===undefined||typeof v.teachingAreas.scheduleIntro==="string")&&
 (v.teachingAreas.scheduleIntroSource===undefined||typeof v.teachingAreas.scheduleIntroSource==="string")&&
 (v.teachingAreas.waitingListWelcome===undefined||typeof v.teachingAreas.waitingListWelcome==="boolean");
}


export const legacyHeroFollowUp = "Whether you're a complete beginner or finding your confidence again, let's talk about what would help you feel comfortable behind the wheel.";

const profileHosts: Record<string, string[]> = {
 facebook: ["facebook.com","www.facebook.com","m.facebook.com"],
 instagram: ["instagram.com","www.instagram.com","m.instagram.com"],
 youtube: ["youtube.com","www.youtube.com","m.youtube.com"],
 tiktok: ["tiktok.com","www.tiktok.com","m.tiktok.com"],
 x: ["x.com","www.x.com","twitter.com","www.twitter.com","mobile.twitter.com"],
};

export function socialProfileUrl(platform: string, value: string) {
 if (!Object.hasOwn(profileHosts, platform)) return undefined;
 try {
  const url = new URL(value);
  if(url.protocol === "https:" && !url.username && !url.password && !url.port &&
    profileHosts[platform].includes(url.hostname) && url.pathname !== "/") return url.href;
 } catch { /* Invalid URL. */ }
 return undefined;
}

/** Stable snapshot of the local-time schedule used when drafting the introduction. */
export function workingHoursSource(hours:WeeklyWorkingHours|null|undefined):string {
 return JSON.stringify(hours?.map(d=>[d.day,d.isWorkingDay,d.startTime,d.endTime])??null);
}
export function isScheduleIntroStale(config:WebsiteConfig):boolean {
 const area=config.teachingAreas;
 return !!area.scheduleIntro && area.scheduleIntroSource!==workingHoursSource(area.workingHours);
}

export function savedAssistantLabel(config:WebsiteConfig):string{
 const legacy=config.hero.assistantCtaLabel?.trim();
 return config.assistant.displayName?.trim() || (legacy && legacy.length<=60 && !legacy.startsWith("Not sure where to start?") ? legacy : "");
}
export function assistantDisplayName(config:WebsiteConfig):string{return savedAssistantLabel(config)||`Ask ${config.branding.schoolName.trim().split(/\s+/)[0]||'us'}`;}
