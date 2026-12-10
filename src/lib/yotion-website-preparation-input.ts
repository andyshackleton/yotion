import {isBrandColour,isLearnerReviews,isWeeklyWorkingHours,type CustomerFacts} from "./yotion-customer-facts";

type RecordInput=Record<string,unknown>;
const record=(v:unknown):RecordInput=>v&&typeof v==="object"&&!Array.isArray(v)?v as RecordInput:{};
const str=(v:unknown)=>typeof v==="string"?v.trim():"";
const list=(v:unknown)=>str(v).split("|").map(s=>s.trim()).filter(Boolean);
const transmission=(v:unknown):"manual"|"automatic"|"both"|null=>{
 const s=str(v).toLowerCase();return s==="manual"||s==="automatic"||s==="both"?s:null;
};
const price=(v:unknown)=>{const s=str(v);return /^\d{1,3}(?:\.\d{1,2})?$/.test(s)&&Number(s)>0?s:null;};

/** Confirmed source information only. Missing information remains missing. */
export interface WebsitePreparationInput {
 version:1;
 schoolName:string;
 location:string;
 schoolNotes:string;
 schoolCharacteristics:string[];
 instructor:{name:string;notes:string;experience:string;teachingStyle:string[]};
 lessons:{transmission:"manual"|"automatic"|"both"|null;manualHourlyPrice:string|null;automaticHourlyPrice:string|null;notes:string;areas:string;availabilityNotes:string;workingHours:CustomerFacts["workingHours"]};
 contact:{methods:string[];publicEmail:string;publicPhone:string;whatsapp:string;facebook:string;instagram:string;otherLinks:string;notes:string};
 branding:{preferredColour:string;colour:CustomerFacts["brandColour"];notes:string;domain:string;domainStatus:string};
 reviews:CustomerFacts["learnerReviews"];
 additionalNotes:string;
}

export function paidOrderPreparationInput(details:RecordInput):WebsitePreparationInput{
 const facts=record(details.customerFacts);
 const mode=transmission(details.transmission);
 return {version:1,schoolName:str(details.school),location:str(facts.location)||str(details.location),schoolNotes:str(details.school_intro),schoolCharacteristics:list(details.school_characteristics),
 instructor:{name:str(details.instructor_name),notes:str(details.instructor_intro),experience:str(details.instructor_experience),teachingStyle:list(details.teaching_style)},
 lessons:{transmission:mode,manualHourlyPrice:mode==="manual"||mode==="both"?price(details.manual_hourly_price):null,automaticHourlyPrice:mode==="automatic"||mode==="both"?price(details.automatic_hourly_price):null,notes:str(details.lessons),areas:str(details.areas),availabilityNotes:str(details.availability),workingHours:isWeeklyWorkingHours(facts.workingHours)?facts.workingHours:null},
 contact:{methods:list(details.contact_methods),publicEmail:str(details.public_email),publicPhone:str(details.public_phone),whatsapp:str(details.whatsapp_number),facebook:str(details.facebook),instagram:str(details.instagram),otherLinks:str(details.other_socials),notes:str(details.contact_preference)},
 branding:{preferredColour:str(details.colour),colour:isBrandColour(facts.brandColour)?facts.brandColour:null,notes:str(details.branding),domain:str(details.domain),domainStatus:str(details.domain_status)},
 reviews:facts.reviewsPermission===true&&isLearnerReviews(facts.learnerReviews)?facts.learnerReviews:[],additionalNotes:str(details.notes)};
}

/** Demo contact email and requester name are not confirmed public contact details. */
export function demoPreparationInput(request:RecordInput):WebsitePreparationInput{
 const facts=record(request.preparation_facts);
 const structured=facts.version===1;
 const input=paidOrderPreparationInput({customerFacts:structured?{brandColour:facts.colourPreference}:undefined,school:request.school,location:structured?facts.locality:"",instructor_name:structured?facts.instructorName:"",transmission:structured?facts.transmission:null,manual_hourly_price:structured?facts.manualHourlyPrice:null,automatic_hourly_price:structured?facts.automaticHourlyPrice:null,areas:structured&&Array.isArray(facts.teachingAreas)?facts.teachingAreas.map(str).filter(Boolean).join("\n"):"",lessons:structured?facts.pricingNotes:"",colour:structured?facts.brandColour:request.brand_colour||request.preferred_brand_colour,notes:request.notes});
 return input;
}
