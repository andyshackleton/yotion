import {confirmedTeachingAreas} from "./yotion-website-location";
import type {WebsitePreparationInput} from "./yotion-website-preparation-input";
import type {WebsiteConfig} from "./yotion-website-config";
type FAQ=WebsiteConfig["faq"]["items"][number];
export const FAQ_HEADING="It's okay to ask.";
export function standardWebsiteFaq(input:WebsitePreparationInput,options:{illustrativeHours?:boolean;demo?:boolean}={}):FAQ[]{
 const l=input.lessons,mode=l.transmission;
 const prices:string[]=[];
 if((mode==="manual"||mode==="both")&&l.manualHourlyPrice)prices.push("Manual lessons cost £"+Number(l.manualHourlyPrice).toFixed(2)+" per hour.");
 if((mode==="automatic"||mode==="both")&&l.automaticHourlyPrice)prices.push("Automatic lessons cost £"+Number(l.automaticHourlyPrice).toFixed(2)+" per hour.");
 const complete=mode==="manual"?!!l.manualHourlyPrice:mode==="automatic"?!!l.automaticHourlyPrice:mode==="both"?!!l.manualHourlyPrice&&!!l.automaticHourlyPrice:false;
 const areas=confirmedTeachingAreas(input);
 const hours=l.workingHours;
 const evening=hours?.some(d=>d.isWorkingDay&&d.endTime&&d.endTime>"17:00");
 const weekend=hours?.some(d=>d.isWorkingDay&&["saturday","sunday","sat","sun"].includes(String(d.day).toLowerCase()));
 return [
 {id:"lesson-type",question:"What type of driving lessons do you offer?",answer:mode==="both"?"Manual and automatic driving lessons are offered.":mode==="manual"?"Manual driving lessons are offered.":mode==="automatic"?"Automatic driving lessons are offered.":"Get in touch to confirm which type of driving lesson is offered."},
 {id:"lesson-price",question:"How much do driving lessons cost?",answer:[...prices,...(complete?[]:["Please enquire to confirm lesson prices."])].join(" ")},
 {id:"coverage",question:"Which areas do you cover?",answer:(areas.length?"Teaching areas: "+areas.join(", ").trimEnd().replace(/[.]+$/, "")+". ":"")+"Share your pickup area when you enquire so the instructor can confirm whether lessons are available there."},
 {id:"beginners",question:"I've never driven before. Can I start lessons?",answer:input.schoolCharacteristics.includes("Beginners")?"Beginner lessons are offered. Share your experience when you enquire about starting lessons.":"Tell the instructor that you are new to driving when you enquire about lessons."},
 {id:"nervous",question:"I'm nervous about learning to drive. Can you help?",answer:input.schoolCharacteristics.includes("Nervous learners")?"The instructor welcomes nervous learners. Share any concerns when you enquire.":"Tell the instructor what makes you nervous so you can discuss your needs before booking."},
 {id:"duration",question:"How long is each driving lesson?",answer:options.demo&&l.notes?l.notes+" Confirm lesson lengths with the instructor before booking.":"Please ask the instructor about lesson lengths before booking."},
 {id:"evenings-weekends",question:"Do you offer evening or weekend lessons?",answer:options.illustrativeHours?"The demonstration shows example teaching hours, including evenings and Saturday. Actual working hours and available lesson slots must be confirmed with the instructor.":hours?(evening||weekend?"The supplied teaching hours include "+(evening&&weekend?"evenings and weekends":evening?"evenings":"weekends")+". Ask about actual available lesson slots.":"The supplied teaching hours do not include evenings or weekends. Please enquire to discuss suitable times."):"Please enquire about evening or weekend lesson times."},
 {id:"terms",question:"What are your payment and cancellation terms?",answer:"Confirm payment arrangements and cancellation terms with the instructor before booking."},
 {id:"first-lesson",question:"How do I book my first lesson?",answer:"Use the enquiry form to share your area, experience and preferred lesson times. The instructor can then discuss suitable arrangements with you."}
 ];
}
export function mergeWebsiteFaq(existing:FAQ[],proposed:FAQ[]):FAQ[]{
 const normal=(s:string)=>s.trim().toLowerCase().replace(/[’]/g,"'");
 const result=existing.slice();
 for(const item of proposed)if(!result.some(x=>x.id===item.id||normal(x.question)===normal(item.question)))result.push(item);
 return result.slice(0,20);
}
