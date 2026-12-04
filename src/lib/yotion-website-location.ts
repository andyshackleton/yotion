import type {WebsitePreparationInput} from "./yotion-website-preparation-input";
export function confirmedTeachingAreas(input:WebsitePreparationInput):string[]{
 return [...new Set(input.lessons.areas.split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean))];
}
export function websiteEyebrow(input:WebsitePreparationInput):string{
 const mode=input.lessons.transmission;
 const prefix=mode==="both"?"MANUAL & AUTOMATIC DRIVING LESSONS":mode==="manual"?"MANUAL DRIVING LESSONS":mode==="automatic"?"AUTOMATIC DRIVING LESSONS":"DRIVING LESSONS";
 const locality=input.location.trim();
 // Only use a supplied locality-like value, never a postcode or street address.
 if(!locality||!/^\p{L}[\p{L} .’'-]{0,49}$/u.test(locality))return prefix;
 const label=prefix+" IN "+locality.toUpperCase();
 return label.length<=100?label:prefix;
}
