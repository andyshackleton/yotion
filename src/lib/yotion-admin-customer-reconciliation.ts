import "server-only";
import {completeConvertedCustomerContent} from "./yotion-converted-customer-content";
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
 const fingerprint=createHash("sha256").update(JSON.stringify(expected)).digest("hex");
 return {website,original,input,proposal,expected,fingerprint};
}
