import "server-only";
import {completeConvertedCustomerContent} from "./yotion-converted-customer-content";
import {applyWebsiteCopy,validateGeneratedWebsiteCopy} from "./yotion-website-copy-generation";
import {createHash} from "node:crypto";
import {db} from "./yotion-db";
import {getWebsite} from "./yotion-website-repository";
import {isWebsiteConfig} from "./yotion-website-config";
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
 if(typeof origin.data!=="string"||!origin.data)return null;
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
 return {website,original,input,proposal,expected,fingerprint,sourceHash,prepared};
}
