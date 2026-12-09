import {websiteEyebrow,confirmedTeachingAreas} from "./yotion-website-location";
import {standardWebsiteFaq,FAQ_HEADING} from "./yotion-website-faq";
import {starterWebsiteConfig,BRAND_COLOURS,socialProfileUrl,type WebsiteConfig,type BrandColour} from "./yotion-website-config";
import type {WebsitePreparationInput} from "./yotion-website-preparation-input";

export interface InitialWebsiteDraft {config:WebsiteConfig;reviewItems:string[]}

/** Only use for a new draft. Never replace an existing edited configuration. */
export function initialiseWebsiteDraft(input:WebsitePreparationInput):InitialWebsiteDraft{
 if(!input.schoolName.trim())throw Error("School name is required.");
 const reviewItems:string[]=[];
 const preferred=input.branding.preferredColour.toLowerCase();
 const requested=input.branding.colour?.name.trim().toLowerCase()||preferred;
 const selected=requested==="navy blue"?"navy":requested;
 const colour=BRAND_COLOURS.includes(selected as BrandColour)?selected as BrandColour:"green";
 const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.contact.publicEmail)?input.contact.publicEmail:"";
 const config=starterWebsiteConfig({schoolName:input.schoolName,colour,email,transmission:input.lessons.transmission??undefined});
 config.hero.headline=input.schoolName;
 config.hero.description=input.schoolNotes||"Get in touch to discuss driving lessons.";
 config.hero.eyebrow=websiteEyebrow(input);
 if(input.branding.colour?.hex)config.branding.customColourHex=input.branding.colour.hex;
 else if(!BRAND_COLOURS.includes(selected as BrandColour))reviewItems.push("Confirm brand colour.");
 if(input.instructor.name)config.instructor.name=input.instructor.name;
 else reviewItems.push("Confirm instructor name.");
 config.instructor.biography=input.instructor.notes||"Get in touch to find out more about your instructor.";
 config.lessons.items=[];
 for(const mode of ["manual","automatic"] as const){
  if(input.lessons.transmission!==mode&&input.lessons.transmission!=="both")continue;
  const amount=mode==="manual"?input.lessons.manualHourlyPrice:input.lessons.automaticHourlyPrice;
  config.lessons.items.push({id:"lesson-"+mode,title:(mode==="manual"?"Manual":"Automatic")+" driving lessons",description:"Enquire to discuss availability.",...(amount?{price:"£"+Number(amount).toFixed(2)+"/hour"}:{})});
  if(!amount)reviewItems.push("Confirm "+mode+" lesson price.");
 }
 if(!input.lessons.transmission)reviewItems.push("Confirm lesson types and prices.");
 config.teachingAreas.areas=confirmedTeachingAreas(input);
 if(!config.teachingAreas.areas.length)reviewItems.push("Confirm teaching areas.");
 config.teachingAreas.workingHours=input.lessons.workingHours;
 if(!input.lessons.workingHours)reviewItems.push("Confirm working hours if they should be displayed.");
 if(input.contact.methods.includes("Phone")&&input.contact.publicPhone)config.contact.phone=input.contact.publicPhone;
 if(input.contact.methods.includes("WhatsApp")&&input.contact.whatsapp)config.contact.whatsapp=input.contact.whatsapp;
 const facebook=socialProfileUrl("facebook",input.contact.facebook),instagram=socialProfileUrl("instagram",input.contact.instagram);
 if(facebook||instagram)config.contact.socials={...(facebook?{facebook}:{}),...(instagram?{instagram}:{})};
 if(!email)reviewItems.push("Confirm public enquiry email before publication.");
 config.reviews.items=input.reviews.map((r,i)=>({id:"customer-review-"+(i+1),quote:r.text,attribution:r.reviewerName,permissionConfirmed:true,passDate:r.passedYear+"-"+String(r.passedMonth).padStart(2,"0")}));
 config.faq={heading:FAQ_HEADING,items:standardWebsiteFaq(input)};
 return {config,reviewItems};
}
