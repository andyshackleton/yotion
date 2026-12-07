import {initialiseWebsiteDraft} from "./yotion-website-draft-initialisation";
import {isIllustrativeReview} from "./yotion-illustrative-content";
import {websiteEyebrow} from "./yotion-website-location";
import {standardWebsiteFaq} from "./yotion-website-faq";
import type {WebsitePreparationInput} from "./yotion-website-preparation-input";
import type {ReconciliationProposal} from "./yotion-customer-reconciliation";

export function completeConvertedCustomerContent(proposal:ReconciliationProposal,input:WebsitePreparationInput,original:WebsitePreparationInput):ReconciliationProposal{
 const config=structuredClone(proposal.config),changes=[...proposal.changes];
 const draft=initialiseWebsiteDraft(input).config;
 function set<T extends object,K extends keyof T>(target:T,key:K,value:T[K],field:string){
  if(JSON.stringify(target[key])!==JSON.stringify(value)){changes.push({field,before:target[key],after:value});target[key]=value;}
 }
 const example=/example instructor introduction|illustrates the website layout|personalised with confirmed instructor information/i;
 if(example.test([config.instructor.profileNoteHeading,config.instructor.profileNote].join(" "))){
  const facts=[input.instructor.experience,input.instructor.teachingStyle.join(", "),input.instructor.notes].filter(Boolean);
  set(config.instructor,"profileNoteHeading",facts.length?"About your instructor":undefined,"Instructor profile heading");
  set(config.instructor,"profileNote",facts.length?facts.join(". ").slice(0,1200):undefined,"Instructor profile text");
 }
 if(example.test(config.instructor.biography))set(config.instructor,"biography",draft.instructor.biography,"Instructor biography");
 if(input.schoolName!==original.schoolName)set(config.branding,"schoolName",input.schoolName,"School name");
 if(input.instructor.name&&input.instructor.name!==original.instructor.name)set(config.instructor,"name",input.instructor.name,"Instructor name");
 if(input.lessons.transmission!==original.lessons.transmission){
  set(config.lessons,"items",draft.lessons.items,"Confirmed lesson types and prices");
  set(config.hero,"eyebrow",websiteEyebrow(input),"Lesson type heading");
  const faq=standardWebsiteFaq(input);
  set(config.faq,"items",config.faq.items.map(item=>["lesson-price","transmission"].includes(item.id)?faq.find(x=>x.id===item.id)??item:item),"Lesson FAQ");
 }
 if(input.branding.colour&&JSON.stringify(input.branding.colour)!==JSON.stringify(original.branding.colour)){
  set(config.branding,"colour",draft.branding.colour,"Brand colour");
  set(config.branding,"customColourHex",draft.branding.customColourHex,"Custom brand colour");
 }
 set(config.contact,"email",draft.contact.email,"Public enquiry email");
 set(config.contact,"phone",draft.contact.phone,"Public phone");
 set(config.contact,"whatsapp",draft.contact.whatsapp,"Public WhatsApp");
 set(config.contact,"socials",draft.contact.socials,"Public social links");
 const reviews=config.reviews.items.filter(r=>!isIllustrativeReview(r)&&r.permissionConfirmed===true);
 for(const review of draft.reviews.items)if(!reviews.some(r=>r.quote===review.quote&&r.attribution===review.attribution))reviews.push(review);
 set(config.reviews,"items",reviews,"Permission-confirmed learner reviews");
 if(config.teachingAreas.workingHoursIllustrative&&!input.lessons.workingHours){
  set(config.teachingAreas,"workingHours",null,"Remove illustrative hours");
  set(config.teachingAreas,"workingHoursIllustrative",false,"Illustrative hours flag");
  set(config.teachingAreas,"schedule",undefined,"Remove example schedule");
  set(config.teachingAreas,"scheduleIntro",undefined,"Remove example schedule introduction");
  set(config.teachingAreas,"scheduleIntroSource",undefined,"Remove example schedule source");
 }
 return {config,changes,reviewItems:proposal.reviewItems};
}
