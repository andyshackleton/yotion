import {websiteEyebrow,confirmedTeachingAreas} from "../../../../../lib/yotion-website-location";
import {standardWebsiteFaq,FAQ_HEADING} from "../../../../../lib/yotion-website-faq";
import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../../../lib/yotion-admin-csrf";
import {loadCustomerReconciliation} from "../../../../../lib/yotion-admin-customer-reconciliation";
import {getWebsite} from "../../../../../lib/yotion-website-repository";
import {db} from "../../../../../lib/yotion-db";
import {paidOrderPreparationInput,demoPreparationInput} from "../../../../../lib/yotion-website-preparation-input";
import {generateWebsiteCopy} from "../../../../../lib/yotion-website-copy-generation";
export const dynamic="force-dynamic";
export const maxDuration=120;
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}){
 const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
 if(!await isAdmin()||!isSameOriginPost(request))return json({message:"Not authorised."},403);
 const {id}=await context.params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return json({message:"Invalid website."},400);
 try{
  const website=await getWebsite(id);
  if(!website)return json({message:"Website not found."},404);
  if(website.status!=="draft"&&!await loadCustomerReconciliation(id))return json({message:"AI preparation is available for private drafts or eligible converted customers only."},409);
  let input;
  if(website.order_reference){
   const orders=await db().rpc("yotion_admin_paid_orders");
   if(orders.error||!Array.isArray(orders.data))throw Error("Brief unavailable");
   const order=orders.data.find((o:{order_reference:string})=>o.order_reference===website.order_reference);
   if(!order?.submitted_at||!order.details)return json({message:"Customer brief not submitted."},409);
   input=paidOrderPreparationInput(order.details);
  }else if(website.request_id){
   const result=await db().rpc("yotion_admin_get_demo_request",{p_id:website.request_id});
   if(result.error||!result.data?.request)throw Error("Demo brief unavailable");
   input=demoPreparationInput(result.data.request);
  }else return json({message:"No customer brief is associated with this website."},409);
  return json({copy:await generateWebsiteCopy(input),location:{eyebrow:websiteEyebrow(input),areas:confirmedTeachingAreas(input)},faq:{heading:FAQ_HEADING,items:standardWebsiteFaq(input)}});
 }catch(error){const raw=error instanceof Error?error.message:"Unknown preparation error";const reason=/^(Website copy provider failed \(HTTP \d+\)\.|Website copy generation is not configured\.|Website copy generation incomplete\.|Invalid generated field: [a-zA-Z]+|Generated copy must be plain text\.|Unexpected generated copy fields\.|Invalid generated copy\.|School name required\.|Website preparation input exceeds limit\.|Brief unavailable|Demo brief unavailable)$/.test(raw)?raw:"Unexpected preparation error";console.error("Yotion manual website copy preparation failed:",reason);return json({message:reason+" Existing website content is unchanged. Please retry."},503);}
}
