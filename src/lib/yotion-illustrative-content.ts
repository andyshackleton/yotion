import type {WebsiteConfig} from "./yotion-website-config";
import {greenlaneSampleConfig} from "./yotion-greenlane-sample-config";
type Review=WebsiteConfig["reviews"]["items"][number];
export const illustrativeReviews:Review[]=[
 {id:"example-review-1",theme:"FINDING CONFIDENCE",quote:"Each lesson helped me feel more comfortable behind the wheel.",attribution:"Example learner 1",illustrative:true},
 {id:"example-review-2",theme:"MAKING PROGRESS",quote:"Having a clear plan made it easier to see how I was improving.",attribution:"Example learner 2",illustrative:true},
 {id:"example-review-3",theme:"A NEW BEGINNING",quote:"Learning step by step made driving feel much more manageable.",attribution:"Example learner 3",illustrative:true}
];
export function isIllustrativeReview(r:Review):boolean{
 return r.illustrative===true||/^example learner [123]$/i.test(r.attribution.trim())||[...illustrativeReviews,...greenlaneSampleConfig.reviews.items].some(x=>x.quote.trim()===r.quote.trim());
}
export function customerContent(config:WebsiteConfig,allowExamples=false):WebsiteConfig{
 const next=structuredClone(config),sample=greenlaneSampleConfig.instructor;
 if(next.teachingAreas.scheduleIntro?.trim()==="These example areas and hours demonstrate how a school can present its coverage and teaching week."){
  delete next.teachingAreas.scheduleIntro;
  delete next.teachingAreas.scheduleIntroSource;
 }
 if(next.instructor.biography===sample.biography)next.instructor.biography="Get in touch to discuss your driving experience and what you would like to achieve.";
 if(next.instructor.profileNote===sample.profileNote||next.instructor.profileNoteHeading===sample.profileNoteHeading){delete next.instructor.profileNote;delete next.instructor.profileNoteHeading;}
 if(next.instructor.heading===sample.heading&&next.instructor.name!==sample.name)next.instructor.heading="Meet your instructor.";
 next.reviews.items=next.reviews.items.filter(r=>!isIllustrativeReview(r));
 if(allowExamples&&!next.reviews.items.length){next.reviews.items=structuredClone(illustrativeReviews);next.reviews.heading="Small achievements.\nLife-changing moments.";}
 return next;
}
