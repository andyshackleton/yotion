import {isWebsiteConfig,workingHoursSource,type WebsiteConfig} from "./yotion-website-config";
import {paidOrderPreparationInput,type WebsitePreparationInput} from "./yotion-website-preparation-input";
import {confirmedTeachingAreas,websiteEyebrow} from "./yotion-website-location";
import {standardWebsiteFaq} from "./yotion-website-faq";

export interface ReconciliationChange {field:string;before:unknown;after:unknown}
export interface ReconciliationProposal {config:WebsiteConfig;changes:ReconciliationChange[];reviewItems:string[]}

/** Pure proposal only: no persistence, AI calls, publication or media replacement.
 * Original request facts distinguish customer amendments from administrator edits.
 */
export function proposeCustomerReconciliation(existing:WebsiteConfig,details:Record<string,unknown>,originalDetails:Record<string,unknown>):ReconciliationProposal {
 return proposeNormalisedCustomerReconciliation(existing,paidOrderPreparationInput(details),paidOrderPreparationInput(originalDetails));
}

export function proposeNormalisedCustomerReconciliation(existing:WebsiteConfig,input:WebsitePreparationInput,original:WebsitePreparationInput):ReconciliationProposal {
 if(!isWebsiteConfig(existing))throw Error("Invalid existing website configuration.");
 const config=structuredClone(existing),changes:ReconciliationChange[]=[],reviewItems:string[]=[];
 const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
 function set<T extends object,K extends keyof T>(target:T,key:K,value:T[K],field:string){
  if(!same(target[key],value)){changes.push({field,before:structuredClone(target[key]),after:structuredClone(value)});target[key]=structuredClone(value);}
 }
 function amended<T extends object,K extends keyof T>(target:T,key:K,value:T[K],baseline:unknown,field:string){
  if(!same(value,baseline))set(target,key,value,field);
 }
 if(input.schoolName&&input.schoolName!==original.schoolName)reviewItems.push("School name changed: review identity, headings, assistant and SEO together.");
 if(input.instructor.name!==original.instructor.name)reviewItems.push("Instructor name changed: review name and related headings together.");
 const areas=confirmedTeachingAreas(input),oldAreas=confirmedTeachingAreas(original);
 if(areas.length)amended(config.teachingAreas,"areas",areas,oldAreas,"Teaching areas");
 else reviewItems.push("Confirm teaching areas.");
 if(input.lessons.workingHours){
  const changed=!same(config.teachingAreas.workingHours,input.lessons.workingHours);
  set(config.teachingAreas,"workingHours",input.lessons.workingHours,"Confirmed working hours");
  set(config.teachingAreas,"workingHoursIllustrative",false,"Illustrative hours flag");
  if(changed&&config.teachingAreas.scheduleIntro)reviewItems.push("Review schedule introduction against confirmed working hours.");
 }else if(config.teachingAreas.workingHoursIllustrative)reviewItems.push("Remove example working hours or obtain confirmed hours before launch.");
 if(input.lessons.transmission!==original.lessons.transmission){
  reviewItems.push("Lesson transmission changed: review lesson cards, hero and FAQ together.");
 }else{
  for(const mode of ["manual","automatic"] as const){
   if(input.lessons.transmission!==mode&&input.lessons.transmission!=="both")continue;
   const key=mode==="manual"?"manualHourlyPrice":"automaticHourlyPrice";
   const item=config.lessons.items.find(x=>x.id==="lesson-"+mode);
   if(!item){reviewItems.push("Review missing "+mode+" lesson card.");continue;}
   if(input.lessons[key]!==original.lessons[key]){
    if(input.lessons[key])set(item,"price","£"+Number(input.lessons[key]).toFixed(2)+" / hour",mode+" lesson price");
    else reviewItems.push("Confirm "+mode+" lesson price before launch.");
   }
   if(input.lessons.notes!==original.lessons.notes)set(item,"priceNote",input.lessons.notes||undefined,mode+" pricing note");
  }
 }
 if(input.location!==original.location&&config.hero.eyebrow===websiteEyebrow(original))set(config.hero,"eyebrow",websiteEyebrow(input),"Hero locality");
 if(input.location!==original.location)reviewItems.push("Review locality references and SEO.");
 const affected=new Set<string>();
 if(!same(areas,oldAreas)&&areas.length)affected.add("coverage");
 if(input.lessons.workingHours&&(!same(existing.teachingAreas.workingHours,input.lessons.workingHours)||existing.teachingAreas.workingHoursIllustrative))affected.add("evenings-weekends");
 if(input.lessons.transmission===original.lessons.transmission&&(input.lessons.manualHourlyPrice!==original.lessons.manualHourlyPrice||input.lessons.automaticHourlyPrice!==original.lessons.automaticHourlyPrice))affected.add("lesson-price");
 if(input.schoolCharacteristics.includes("Beginners")!==original.schoolCharacteristics.includes("Beginners"))affected.add("beginners");
 if(input.schoolCharacteristics.includes("Nervous learners")!==original.schoolCharacteristics.includes("Nervous learners"))affected.add("nervous");
 const faq=standardWebsiteFaq(input),baselineFaq=standardWebsiteFaq(original,{demo:true,illustrativeHours:existing.teachingAreas.workingHoursIllustrative});
 for(const proposed of faq.filter(x=>affected.has(x.id))){
  const current=config.faq.items.find(x=>x.id===proposed.id),baseline=baselineFaq.find(x=>x.id===proposed.id);
  if(current&&baseline&&same(current,baseline))set(current,"answer",proposed.answer,"FAQ: "+current.question);
  else reviewItems.push("Review FAQ: "+proposed.question);
 }
 if(input.lessons.notes!==original.lessons.notes)reviewItems.push("Review lesson duration and pricing FAQ.");
 if(input.instructor.notes||input.instructor.teachingStyle.length||input.schoolNotes)reviewItems.push("Review instructor biography and hero introduction against submitted facts.");
 if(config.reviews.items.some(x=>x.illustrative)||input.reviews.length)reviewItems.push("Reconcile illustrative and permission-confirmed learner reviews.");
 if(!input.contact.publicEmail)reviewItems.push("Confirm public enquiry email before launch.");
 reviewItems.push("Review public contact methods, branding, media, assistant knowledge and SEO before launch.");
 if(config.teachingAreas.scheduleIntro&&config.teachingAreas.scheduleIntroSource!==workingHoursSource(config.teachingAreas.workingHours))reviewItems.push("Schedule introduction is stale.");
 return {config,changes,reviewItems:[...new Set(reviewItems)]};
}
