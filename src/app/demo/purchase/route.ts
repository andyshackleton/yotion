import {db,lookupToken} from "../../../lib/yotion-db";
import {stripeOrderConfigurations} from "../../../lib/yotion-stripe-order";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store, private","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"};
const fail=(message:string,status:number)=>new Response(message,{status,headers});
export async function POST(request:Request){
 if(process.env.YOTION_DEMO_PURCHASE_ENABLED!=="true")return fail("Demonstration purchases are not yet available.",503);
 if(request.headers.get("origin")!=="https://yotion.co.uk")return fail("Invalid request origin.",403);
 let form:FormData;
 try{form=await request.formData()}catch{return fail("Invalid request.",400)}
 const token=form.get("token"),plan=form.get("plan");
 if(typeof token!=="string"||(plan!=="essential"&&plan!=="managed"))return fail("Invalid request.",400);
 const mode=process.env.YOTION_DEMO_PURCHASE_MODE;
 if(mode!=="test"&&mode!=="live")return fail("Checkout unavailable.",503);
 const live=mode==="live";
 const urlValue=live?(plan==="essential"?process.env.YOTION_DEMO_LIVE_ESSENTIAL_URL:process.env.YOTION_DEMO_LIVE_MANAGED_URL):(plan==="essential"?process.env.YOTION_DEMO_TEST_ESSENTIAL_URL:process.env.YOTION_DEMO_TEST_MANAGED_URL);
 if(!urlValue||!stripeOrderConfigurations().some(c=>c.liveMode===live))return fail("Checkout unavailable.",503);
 let url:URL;
 try{url=new URL(urlValue)}catch{return fail("Checkout unavailable.",503)}
 if(url.origin!=="https://buy.stripe.com"||url.username||url.password||url.search||url.hash||!/^\/(?:test_)?[a-zA-Z0-9]+$/.test(url.pathname)||url.pathname.startsWith("/test_")===live)return fail("Checkout unavailable.",503);
 try{
  const record=await lookupToken(token);
  if(!record||typeof record.id!=="string")return fail("Your private progress link is no longer available.",403);
  if(!live&&record.id!==process.env.YOTION_DEMO_TEST_REQUEST_ID)return fail("Test checkout is not available for this demonstration.",403);
  if(!["ready","sent","approved"].includes(record.status))return fail("This demonstration is not available for purchase.",409);
  const {data,error}=await db().rpc("yotion_create_demo_conversion_intent",{p_request_id:record.id,p_plan:plan,p_live_mode:live});
  if(error||typeof data!=="string")return fail("Unable to prepare checkout. Please contact Yotion.",409);
  url.searchParams.set("client_reference_id","yotion-demo-"+data);
  return new Response(null,{status:303,headers:{...headers,Location:url.toString()}});
 }catch{ return fail("Unable to prepare checkout. Please try again later.",503); }
}
