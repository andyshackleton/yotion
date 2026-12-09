import {standardWebsiteFaq,FAQ_HEADING} from "./yotion-website-faq";
import {workingDays,type WeeklyWorkingHours} from "./yotion-customer-facts";
import {initialiseWebsiteDraft,type InitialWebsiteDraft} from "./yotion-website-draft-initialisation";
import type {WebsitePreparationInput} from "./yotion-website-preparation-input";
import {illustrativeReviews} from "./yotion-illustrative-content";

export function illustrativeWorkingWeek():WeeklyWorkingHours{
 const ends=["18:00","20:00","18:00","20:00","17:00","13:00",null];
 return workingDays.map((day,i)=>({day,isWorkingDay:i!==6,startTime:i===6?null:"09:00",endTime:ends[i]}));
}

/** Private demonstration only. Do not use as paid publication content. */
export function initialiseDemonstration(input:WebsitePreparationInput):InitialWebsiteDraft{
 const result=initialiseWebsiteDraft(input);
 const {config}=result;
 config.hero.headline="Your road to";
 config.hero.headlineAccent="feeling confident.";
 config.hero.description="A calm start. A clear plan. Lessons that move at your pace.\n\nWhether you're a complete beginner or finding your confidence again, let's talk about what would help you feel comfortable behind the wheel.";
 config.hero.customIntro=true;
 config.hero.primaryCtaLabel="Ask about your first lesson";
 config.hero.assistantCtaLabel="Not sure where to start? Ask "+input.schoolName;
 config.lessons.heading=config.lessons.items.length&&config.lessons.items.every(item=>item.price)?"Simple lessons. Clear prices.":"Know what to expect.";
 config.lessons.intro="";
 for(const item of config.lessons.items){
  const manual=item.id==="lesson-manual";
  item.title=manual?"Manual lessons":"Automatic lessons";
  item.description=manual?"Build confidence with clutch control, gear changes, road awareness and everyday driving skills, one step at a time.":"Build control, road awareness and everyday driving skills with a plan for each session.";
  if(item.price)item.price=item.price.replace("/hour"," / hour");
  if(input.lessons.notes)item.priceNote=input.lessons.notes;
 }
 config.instructor.heading=input.instructor.name?"Hello, I'm "+input.instructor.name+".":"Meet your instructor.";
 if(!input.instructor.notes){
  config.instructor.biography="Learning to drive is a personal journey. Your first lesson is an opportunity to talk about your experience, ask questions and discuss what you would like to achieve.\n\nTogether, you can agree a starting point and work towards becoming more comfortable behind the wheel.";
  config.instructor.profileNoteHeading="Example instructor introduction";
  config.instructor.profileNote="This introduction illustrates the website layout and will be personalised with confirmed instructor information before launch.";
 }
 if(!config.reviews.items.length){
  config.reviews.heading="Small achievements.\nLife-changing moments.";
  config.reviews.items=structuredClone(illustrativeReviews);
 }
 if(!input.lessons.workingHours){
  config.teachingAreas.workingHours=illustrativeWorkingWeek();
  config.teachingAreas.workingHoursIllustrative=true;
 }
 config.faq={heading:FAQ_HEADING,items:standardWebsiteFaq(input,{demo:true,illustrativeHours:config.teachingAreas.workingHoursIllustrative})};
 config.assistant.enabled=true;
 config.assistant.welcomeMessage="Hi, I’m the "+input.schoolName+" demonstration assistant. Ask about lesson prices, teaching areas or getting started. Example teaching hours are not confirmed availability, and I cannot book lessons.";
 config.contact.heading="Let's see what\ncould work for you.";
 config.contact.description="Share your area, experience and preferred lesson times so your instructor can discuss the next steps with you.";
 config.footer={...config.footer,description:"A clear plan. Your own pace. Your road to independence."};
 const label=config.hero.eyebrow.toLowerCase();
 config.seo={title:(input.schoolName+" | "+label).slice(0,70),description:("Explore "+label+" with "+input.schoolName+". Find lesson prices, teaching areas and how to enquire.").slice(0,160)};
 return result;
}
