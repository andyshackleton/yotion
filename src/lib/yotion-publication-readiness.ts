import {isWebsiteConfig} from "./yotion-website-config";
import {isIllustrativeReview,customerContent} from "./yotion-illustrative-content";
export function publicationContentIssues(value:unknown):string[]{
 if(!isWebsiteConfig(value))return ["Save a valid website configuration."];
 const c=value,issues:string[]=[];
 if(!c.branding.schoolName.trim()||!c.hero.headline.trim()||!c.hero.description.trim())issues.push("Confirm school identity and homepage content.");
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.contact.email.trim()))issues.push("Confirm a valid enquiry email.");
 if(c.reviews.items.some(isIllustrativeReview))issues.push("Remove illustrative reviews from saved content.");
 if(c.reviews.items.some(r=>!r.quote.trim()||!r.attribution.trim()||r.permissionConfirmed!==true))issues.push("Confirm permission for every genuine review, or remove it.");
 if(c.teachingAreas.workingHoursIllustrative)issues.push("Confirm actual working hours or remove the illustrative schedule.");
 if(c.instructor.profileNoteHeading==="Example instructor introduction")issues.push("Confirm instructor introduction before publication.");
 const clean=customerContent(c);
 if(JSON.stringify(clean.instructor)!==JSON.stringify(c.instructor))issues.push("Remove inherited fictional instructor content.");
 return issues;
}
