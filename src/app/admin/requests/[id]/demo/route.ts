import {isWebsiteConfig,BRAND_COLOURS} from "../../../../../lib/yotion-website-config";
import {initialiseDemonstration} from "../../../../../lib/yotion-demonstration-content-profile";
import {demoPreparationInput} from "../../../../../lib/yotion-website-preparation-input";
import {isSameOriginPost} from "../../../../../lib/yotion-admin-csrf";
import {demoLink,parseDemoLink} from "../../../../../lib/yotion-demo-url";
import {NextRequest,NextResponse} from "next/server";
import {createHash,randomBytes} from "node:crypto";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {db} from "../../../../../lib/yotion-db";
export const dynamic="force-dynamic";
const back=(r:NextRequest,id:string,result:string)=>NextResponse.redirect(new URL("/admin/requests/"+id+"?demo="+result,r.url),303);
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await context.params;if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Invalid request",{status:400});
 const f=await request.formData(),action=String(f.get("action")||"");
 try{
  const {data:requestData,error:requestError}=await db().rpc("yotion_admin_get_demo_request",{p_id:id});
  if(requestError||!requestData?.request)throw Error("Request unavailable");
  if(action==="publish"){
   const existing=await db().rpc("yotion_admin_get_website_demo",{p_request_id:id});
   if(existing.error||!existing.data)throw Error("No demo");
   const result=await db().rpc("yotion_admin_publish_website_demo",{p_request_id:id});
   if(result.error||result.data!==true)throw Error("Publish failed");
   const status=await db().rpc("yotion_admin_update_demo_request",{p_id:id,p_status:"ready",p_note:"Personalised website demonstration published",p_demo_url:null});
   if(status.error)throw Error("Status update failed");
   return back(request,id,"published");
  }
  if(action!=="create")return back(request,id,"invalid");
  const automatic=f.get("automatic")==="1";
  const school=String(automatic?requestData.request.school:f.get("school")||"").trim().slice(0,120),slug=automatic?((school.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40).replace(/-$/,"")||"school")+"-"+id):String(f.get("slug")||"").trim().toLowerCase(),theme=String(automatic?(demoPreparationInput(requestData.request).branding.preferredColour||"green"):f.get("theme")||"green");
  const existing=await db().rpc("yotion_admin_get_website_demo",{p_request_id:id});
  if(existing.error)throw existing.error;
  if(automatic&&existing.data)return NextResponse.redirect(new URL("/admin/requests/"+id+"/workspace",request.url),303);
  // The setup form edits identity and theme only. Never overwrite structured website content
  // with missing form values when an existing demo is updated.
  const headline=String(existing.data?.headline||"Learn to drive with confidence").trim();
  const intro=String(existing.data?.introduction||"Get in touch to ask about lessons, teaching areas and availability.").trim();
  const lessons=String(existing.data?.lesson_details||"").trim();
  const areas=String(existing.data?.teaching_areas||(automatic?demoPreparationInput(requestData.request).lessons.areas:"")||"").trim();
  if(!school||!headline||!intro||!slug.match(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)||slug.length>80||school.length>120||headline.length>180||intro.length>600||lessons.length>2500||areas.length>1000)return back(request,id,"invalid");
  // Preserve the existing access token when editing. New tokens are generated only for a new demo.
  // The full token is retained in the saved demo URL on the request, never in the demo RPC response.
  let token="";
  const oldUrl=String(requestData.request.demo_url||"");
  if(existing.data&&oldUrl)token=parseDemoLink(oldUrl)?.token||"";
  // A missing customer link must not prevent editing an existing draft.
  // Generate a new private token and save it alongside the updated website.
  if(!token)token=randomBytes(24).toString("base64url");
  const hash=createHash("sha256").update(token).digest("hex");
  const upsert=await db().rpc("yotion_admin_upsert_website_demo",{p_request_id:id,p_slug:slug,p_school:school,p_theme:BRAND_COLOURS.includes(theme as typeof BRAND_COLOURS[number])?theme:"green",p_headline:headline,p_intro:intro,p_lessons:lessons,p_areas:areas,p_email:String(requestData.request.email),p_access_hash:hash});
  if(upsert.error||upsert.data!==true)throw upsert.error||Error("Unable to save demo");
  const original=isWebsiteConfig(existing.data?.config)?existing.data.config:initialiseDemonstration(demoPreparationInput({...requestData.request,school,postcode:areas,brand_colour:theme})).config;
  const config=structuredClone(original);
  config.branding.schoolName=school;
  config.branding.colour=BRAND_COLOURS.includes(theme as typeof BRAND_COLOURS[number])?theme as typeof BRAND_COLOURS[number]:"green";
  const seeded=await db().rpc("yotion_admin_save_website_config",{p_request_id:id,p_config:config});
  if(seeded.error||seeded.data!==true)throw seeded.error||Error("Unable to save website branding");
  const url=demoLink(slug,token);
  const saved=await db().rpc("yotion_admin_update_demo_request",{p_id:id,p_status:"preparing",p_note:"Personalised demonstration draft saved",p_demo_url:url});
  if(saved.error)throw saved.error;
  return automatic?NextResponse.redirect(new URL("/admin/requests/"+id+"/workspace",request.url),303):back(request,id,"saved");
 }catch(e){console.error("Yotion demo creation failed",e);return f.get("automatic")==="1"?NextResponse.redirect(new URL("/admin/requests/"+id+"/workspace?demo=failed",request.url),303):back(request,id,"failed")}
}
