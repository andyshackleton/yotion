import "server-only";
import {completeConvertedCustomerContent} from "./yotion-converted-customer-content";
import {applyWebsiteCopy,validateGeneratedWebsiteCopy} from "./yotion-website-copy-generation";
import {createHash} from "node:crypto";
import {db} from "./yotion-db";
import {getWebsite} from "./yotion-website-repository";
import {initialiseWebsiteDraft} from "./yotion-website-draft-initialisation";
import {isWebsiteConfig,type WebsiteConfig} from "./yotion-website-config";
import {demoPreparationInput,paidOrderPreparationInput} from "./yotion-website-preparation-input";
import {proposeNormalisedCustomerReconciliation} from "./yotion-customer-reconciliation";

function record(value:unknown):value is Record<string,unknown>{
 return !!value&&typeof value==="object"&&!Array.isArray(value);
}

/** Read-only. Call only from an authenticated administrator route. */
export async function loadCustomerReconciliation(id:string){
 const website=await getWebsite(id);
 if(!website||!isWebsiteConfig(website.config)||!website.order_reference)return null;
 const origin=await db().rpc("yotion_admin_order_conversion",{p_reference:website.order_reference});
 if(origin.error)throw Error("Conversion origin unavailable.");
 if(typeof origin.data!=="string"||!origin.data){
  return website.status==="draft" && website.config.announcement==="Private website demo prepared by Yotion" ? loadOutreachReconciliation(id,website,website.config) : null;
 }
 const [demo,orders]=await Promise.all([
  db().rpc("yotion_admin_get_demo_request",{p_id:origin.data}),
  db().rpc("yotion_admin_paid_orders")
 ]);
 if(demo.error||orders.error||!Array.isArray(orders.data))throw Error("Customer facts unavailable.");
 const request:unknown=demo.data?.request;
 const order=orders.data.find((row:Record<string,unknown>)=>row.order_reference===website.order_reference);
 if(!record(request)||!record(request.preparation_facts)||request.preparation_facts.version!==1||!order?.submitted_at||!record(order.details))return null;
 const original=demoPreparationInput(request),input=paidOrderPreparationInput(order.details);
 if(!original.schoolName||!original.lessons.transmission||!input.schoolName||!input.lessons.transmission)return null;
 const proposal=completeConvertedCustomerContent(proposeNormalisedCustomerReconciliation(website.config,input,original),input,original);
 const expected={p_website_id:id,p_order_reference:website.order_reference,p_request_id:origin.data,p_expected_config:website.config,p_expected_status:website.status,p_expected_facts:request.preparation_facts,p_expected_school:request.school,p_expected_notes:request.notes??null,p_expected_details:order.details,p_config:proposal.config};
 const sourceHash=createHash("sha256").update(JSON.stringify(expected)).digest("hex");
 const stored=await db().from("yotion_reconciliation_copy").select("copy").eq("website_id",id).eq("source_hash",sourceHash).maybeSingle();
 if(stored.error)throw Error("Editorial proposal unavailable.");
 const prepared=!!stored.data;
 if(prepared){
  const before=proposal.config;
  const after=applyWebsiteCopy(before,validateGeneratedWebsiteCopy(stored.data!.copy));
  if(/example instructor introduction|illustrates the website layout|personalised with confirmed instructor information/i.test([after.instructor.profileNoteHeading,after.instructor.profileNote].join(" "))){delete after.instructor.profileNoteHeading;delete after.instructor.profileNote;}
  if(/illustrates the website layout|personalised with confirmed instructor information/i.test(after.instructor.biography))after.instructor.biography=input.instructor.notes||"Get in touch to discuss your driving experience and goals.";
  for(const key of ["hero","lessons","instructor","teachingAreas","reviews","contact","footer","seo"] as const){
   if(JSON.stringify(before[key])!==JSON.stringify(after[key]))proposal.changes.push({field:"Editorial: "+key,before:before[key],after:after[key]});
  }
  proposal.config=after;
  expected.p_config=after;
 }
 const fingerprint=createHash("sha256").update(JSON.stringify(expected)).digest("hex");
 return {website,input,proposal,expected,fingerprint,sourceHash,prepared,kind:"demo" as const};
}

async function loadOutreachReconciliation(
 id:string,
 website: { order_reference:string },
 existing:WebsiteConfig,
){
 const {data,error}=await db().rpc("yotion_admin_outreach_reconciliation_source",{
  p_website_id:id,p_order_reference:website.order_reference,
 });
 if(error)throw Error("Outreach order facts unavailable.");
 if(!record(data)||!record(data.details)||(data.plan!=="managed"&&data.plan!=="essential"))return null;
 const input=paidOrderPreparationInput(data.details);
 if(!input.schoolName||!input.lessons.transmission)return null;

 const expectedBase={p_website_id:id,p_order_reference:website.order_reference,p_expected_config:existing,p_expected_source:data};
 const sourceHash=createHash("sha256").update(JSON.stringify(expectedBase)).digest("hex");
 const stored=await db().from("yotion_reconciliation_copy").select("copy").eq("website_id",id).eq("source_hash",sourceHash).maybeSingle();
 if(stored.error)throw Error("Editorial proposal unavailable.");

 const {config,reviewItems}=initialiseWebsiteDraft(input);
 if(!input.branding.colour?.hex){
  config.branding.colour=existing.branding.colour;
  config.branding.customColourHex=existing.branding.customColourHex;
 }
 config.branding.logoUrl=existing.branding.logoUrl;
 config.hero.imageUrl=existing.hero.imageUrl;
 config.hero.imageAlt=existing.hero.imageAlt;
 config.hero.imageCaption=existing.hero.imageCaption;
 config.instructor.photoUrl=existing.instructor.photoUrl;
 config.instructor.photoAlt=existing.instructor.photoAlt;
 config.instructor.photoCaption=existing.instructor.photoCaption;
 config.assistant={...config.assistant,...existing.assistant,enabled:data.plan==="managed"};
 const proposed=stored.data ? applyWebsiteCopy(config,validateGeneratedWebsiteCopy(stored.data.copy)) : config;
 const changes=(Object.keys(existing) as (keyof WebsiteConfig)[])
  .concat((Object.keys(proposed) as (keyof WebsiteConfig)[]).filter(key=>!(key in existing)))
  .filter(key=>JSON.stringify(existing[key])!==JSON.stringify(proposed[key]))
  .map(key=>({field:key,before:existing[key],after:proposed[key]}));
 const expected={...expectedBase,p_config:proposed};
 const fingerprint=createHash("sha256").update(JSON.stringify(expected)).digest("hex");
 return {website,input,proposal:{config:proposed,changes,reviewItems},expected,fingerprint,sourceHash,prepared:true,kind:"outreach" as const};
}
