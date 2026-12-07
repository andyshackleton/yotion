import {test,expect} from "@playwright/test";
import {proposeCustomerReconciliation,proposeNormalisedCustomerReconciliation} from "../src/lib/yotion-customer-reconciliation";
import {starterWebsiteConfig} from "../src/lib/yotion-website-config";
import {paidOrderPreparationInput,demoPreparationInput} from "../src/lib/yotion-website-preparation-input";
import {standardWebsiteFaq} from "../src/lib/yotion-website-faq";
import {workingDays} from "../src/lib/yotion-customer-facts";
const original={school:"Test school",instructor_name:"Andy",transmission:"Both",manual_hourly_price:"35",automatic_hourly_price:"38",areas:"Aintree, Walton, Fazakerley",lessons:"Two-hour lessons available on request.",location:"Liverpool"};
const hours=workingDays.map((day,i)=>({day,isWorkingDay:i<6,startTime:i<6?"08:00":null,endTime:i<5?"19:00":i===5?"13:00":null}));
const details={...original,areas:original.areas+", Anfield, Norris Green",school_characteristics:"Beginners|Nervous learners",instructor_intro:"Qualified for four years.",customerFacts:{location:"Liverpool",workingHours:hours}};
function fixture(){
 const c=starterWebsiteConfig({schoolName:original.school,colour:"navy",email:"",transmission:"both"});
 c.hero.imageUrl="/hero.webp";c.instructor.photoUrl="/instructor.webp";c.branding.logoUrl="/logo.webp";
 c.teachingAreas.areas=original.areas.split(", ");c.teachingAreas.workingHoursIllustrative=true;
 c.teachingAreas.workingHours=workingDays.map((day,i)=>({day,isWorkingDay:i<6,startTime:i<6?"09:00":null,endTime:i<5?"18:00":i===5?"13:00":null}));
 c.lessons.items=[{id:"lesson-manual",title:"Manual lessons",description:"Edited copy",price:"£35.00 / hour"},{id:"lesson-automatic",title:"Automatic lessons",description:"Edited copy",price:"£38.00 / hour"}];
 c.faq.items=standardWebsiteFaq(paidOrderPreparationInput(original),{demo:true,illustrativeHours:true});
 c.reviews.items=[{id:"example",quote:"Example",attribution:"Example",illustrative:true}];return c;
}
test("V3-shaped reconciliation preserves original and applies confirmed facts",()=>{
 const c=fixture(),snapshot=structuredClone(c),p=proposeCustomerReconciliation(c,details,original);
 expect(c).toEqual(snapshot);expect(p.config.teachingAreas.areas).toEqual(["Aintree","Walton","Fazakerley","Anfield","Norris Green"]);
 expect(p.config.teachingAreas.workingHours).toEqual(hours);expect(p.config.teachingAreas.workingHoursIllustrative).toBe(false);
 expect(p.config.hero).toEqual(c.hero);expect(p.config.branding).toEqual(c.branding);expect(p.config.instructor).toEqual(c.instructor);expect(p.config.lessons).toEqual(c.lessons);
 expect(p.config.faq.items.find(x=>x.id==="coverage")?.answer).toContain("Norris Green");
 expect(p.config.faq.items.find(x=>x.id==="evenings-weekends")?.answer).not.toContain("demonstration");
 expect(p.reviewItems.join(" ")).toContain("public enquiry email");
 expect(p.config.reviews).toEqual(c.reviews);
 expect(proposeCustomerReconciliation(p.config,details,original).changes).toEqual([]);
});
test("unchanged facts preserve administrator edits and custom FAQ",()=>{
 const c=fixture();c.teachingAreas.areas=["Edited area"];c.lessons.items[0].price="£36.00 / hour";
 c.faq.items.find(x=>x.id==="coverage")!.answer="Custom coverage";
 const p=proposeCustomerReconciliation(c,original,original);
 expect(p.config.teachingAreas.areas).toEqual(c.teachingAreas.areas);expect(p.config.lessons).toEqual(c.lessons);
 const amended=proposeCustomerReconciliation(c,details,original);
 expect(amended.config.faq.items.find(x=>x.id==="coverage")?.answer).toBe("Custom coverage");
 expect(amended.reviewItems.join(" ")).toContain("Which areas do you cover?");
});
test("changed prices and transmission are handled separately",()=>{
 const c=fixture(),p=proposeCustomerReconciliation(c,{...original,manual_hourly_price:"40"},original);
 expect(p.config.lessons.items[0].price).toBe("£40.00 / hour");
 expect(p.config.faq.items.find(x=>x.id==="lesson-price")?.answer).toContain("£40.00");
 const changed=proposeCustomerReconciliation(c,{...original,transmission:"Automatic"},original);
 expect(changed.config.lessons).toEqual(c.lessons);expect(changed.reviewItems.join(" ")).toContain("transmission changed");
});

test("structured demo baseline produces equivalent normalised reconciliation",()=>{
 const demo={school:original.school,preparation_facts:{version:1,locality:original.location,instructorName:original.instructor_name,transmission:"both",manualHourlyPrice:"35",automaticHourlyPrice:"38",teachingAreas:original.areas.split(", "),pricingNotes:original.lessons}};
 const c=fixture(),snapshot=structuredClone(c);
 const p=proposeNormalisedCustomerReconciliation(c,paidOrderPreparationInput(details),demoPreparationInput(demo));
 expect(p).toEqual(proposeCustomerReconciliation(c,details,original));
 expect(c).toEqual(snapshot);
 expect(proposeNormalisedCustomerReconciliation(p.config,paidOrderPreparationInput(details),demoPreparationInput(demo)).changes).toEqual([]);
});
