import { brandPalette } from "../../../lib/yotion-brand-palette";
import {initialiseDemonstration} from "../../../lib/yotion-demonstration-content-profile";
import {demoPreparationInput} from "../../../lib/yotion-website-preparation-input";
import {demoLink} from "../../../lib/yotion-demo-url";
import {createHash,randomBytes} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {db,newToken} from "../../../lib/yotion-db";
export const runtime="nodejs";
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const safe=(value:unknown,max:number)=>typeof value==="string"?value.trim().slice(0,max):"";
const escapeHtml=(value:string)=>value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
async function sendEmail(to:string,subject:string,html:string,replyTo?:string){
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.YOTION_FROM_EMAIL,to:[to],...(replyTo?{reply_to:replyTo}:{}),subject,html})});
 if(!response.ok){let details="";try{const result=await response.json();details=JSON.stringify({name:result.name,message:result.message,statusCode:result.statusCode})}catch{}console.error("Yotion Resend delivery failed",{status:response.status,details});throw new Error("Email delivery failed");}
 const result=await response.json() as {id?:string};return result.id||null;
}
export async function POST(request:NextRequest){
 if(!process.env.RESEND_API_KEY||!process.env.YOTION_FROM_EMAIL)return NextResponse.json({error:"Demo requests are temporarily unavailable."},{status:503});
 let body:Record<string,unknown>;
 try{body=await request.json()}catch{return NextResponse.json({error:"Invalid request."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid request."},{status:400});
 if(body.website_url)return NextResponse.json({ok:true});
 const name=safe(body.name,100),school=safe(body.school,140),email=safe(body.email,254);
 const postcode=safe(body.postcode,60),site=safe(body.currentWebsite,250);
 const transmission=safe(body.transmission,20);
 if(!postcode||!(transmission==="manual"||transmission==="automatic"||transmission==="both")){
  return NextResponse.json({error:"Enter your main teaching area and choose which lessons you offer."},{status:400});
 }
 const locality=safe(body.locality,60),areas=safe(body.teachingAreas,250).split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
 const price=(v:unknown)=>{const s=safe(v,10);return /^\d{1,3}(?:\.\d{1,2})?$/.test(s)&&Number(s)>0?s:null;};
 const manualHourlyPrice=transmission!=="automatic"?price(body.manualHourlyPrice):null,automaticHourlyPrice=transmission!=="manual"?price(body.automaticHourlyPrice):null;
 const pricingNotes=safe(body.pricingNotes,450);
 if(!/^(?:GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i.test(postcode))return NextResponse.json({error:"Enter a valid UK business postcode."},{status:400});
 if(!/^\p{L}[\p{L} .’\x27-]{0,59}$/u.test(locality)||!areas.length||areas.some(a=>/^(?:GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i.test(a))||(transmission!=="automatic"&&!manualHourlyPrice)||(transmission!=="manual"&&!automaticHourlyPrice))return NextResponse.json({error:"Enter your town or city, teaching areas and hourly prices."},{status:400});
 const lessons={manual:"Manual",automatic:"Automatic",both:"Manual and automatic"}[transmission];
 const websiteChanges=site?safe(body.websiteChanges,450):"";
 const intakeNotes=["Lesson transmission: "+lessons,websiteChanges?"Existing website — keep or change: "+websiteChanges:""].filter(Boolean).join("\n");
 const extraNotes=safe(body.notes,1200-intakeNotes.length-2);
 const notes=extraNotes?intakeNotes+"\n\n"+extraNotes:intakeNotes;
 const choice=safe(body.brandColour,20);
 const preset=brandPalette.find(colour=>colour.hex===choice);
 const customHex=safe(body.customColourHex,20);
 const custom=choice==="custom"&&/^#[0-9a-f]{6}$/i.test(customHex);
 const colourPreference=preset||(custom?{name:"Custom colour",hex:customHex}:choice==="help"?{name:"Help me choose",hex:null}:null);
 const themes=["green","blue","purple","charcoal","emerald","red","orange","amber","pink","burgundy","navy"];
 if(choice&&!colourPreference&&!themes.includes(choice))return NextResponse.json({error:"Please select a valid brand colour."},{status:400});
 const brandColour=themes.includes(choice)?choice:"green";
 if(!name||!school||!emailPattern.test(email)||body.consent!==true)return NextResponse.json({error:"Please enter your name, school name, valid email and confirm the privacy notice."},{status:400});
 if(!process.env.YOTION_SUPABASE_URL||!process.env.YOTION_SUPABASE_SECRET_KEY){
  const rows=[["Name",name],["School",school],["Email",email],["Business postcode",postcode],["Town or city",locality],["Teaching areas",areas.join(", ")],["Manual hourly price",manualHourlyPrice||""],["Automatic hourly price",automaticHourlyPrice||""],["Pricing notes",pricingNotes],["Website",site],["Brand colour",colourPreference?.hex ? colourPreference.name+" ("+colourPreference.hex+")" : colourPreference?.name||brandColour],["Lessons",lessons],["Website changes",websiteChanges],["Notes",extraNotes]].map(([k,v])=>"<tr><th style='text-align:left;padding:8px'>"+k+"</th><td style='padding:8px'>"+escapeHtml(v)+"</td></tr>").join("");
  try{await sendEmail(process.env.YOTION_ENQUIRY_TO||"andy@drivingschoolfinder.co.uk","Yotion demo request — "+school,"<h2>New demo request</h2><table>"+rows+"</table>",email);return NextResponse.json({ok:true,progressEnabled:false})}catch{return NextResponse.json({error:"We couldn't send your request. Please try again."},{status:502})}
 }
 const preparationFacts={version:1,instructorName:name,locality,teachingAreas:areas,transmission,manualHourlyPrice,automaticHourlyPrice,pricingNotes,brandColour,...(colourPreference?{colourPreference}:{})};
 const config=initialiseDemonstration(demoPreparationInput({school,notes,preparation_facts:preparationFacts})).config;
 const {token,hash}=newToken();const demoToken=randomBytes(24).toString("base64url");const demoHash=createHash("sha256").update(demoToken).digest("hex");let id:string;
 try{
  const {data,error}=await db().rpc("yotion_create_structured_demo_request",{p_name:name,p_school:school,p_email:email,p_postcode:postcode,p_website:site,p_notes:notes,p_token_hash:hash,p_brand_colour:brandColour,p_demo_access_hash:demoHash,p_facts:preparationFacts});
  if(error||!data)throw error||new Error("No request ID returned");
  id=String(data);
  const draft=await db().rpc("yotion_admin_get_website_demo",{p_request_id:id});
  if(draft.error||!draft.data?.slug)throw draft.error||new Error("Starter demo lookup failed");
  const demoUrl=demoLink(String(draft.data.slug),demoToken);
  const saved=await db().rpc("yotion_admin_update_demo_request",{p_id:id,p_status:"received",p_note:null,p_demo_url:demoUrl});
  const seeded=await db().rpc("yotion_admin_save_website_config",{p_request_id:id,p_config:config});
  if(seeded.error||seeded.data!==true)throw seeded.error||new Error("Starter website configuration save failed");
  if(saved.error||saved.data!==true)throw saved.error||new Error("Starter demo URL save failed");
 }catch(error){console.error("Yotion database request failed",error);console.error("Yotion Supabase diagnostics",{urlHost:(()=>{try{return new URL(process.env.YOTION_SUPABASE_URL||"").hostname}catch{return "invalid-url"}})(),keyKind:(()=>{const k=process.env.YOTION_SUPABASE_SECRET_KEY||"";return k.startsWith("sb_secret_")?"sb_secret":k.startsWith("eyJ")?"legacy_jwt":k.startsWith("sb_publishable_")?"publishable":k.startsWith("Bearer ")?"bearer_prefixed":k.trim()!==k?"whitespace":k.length===0?"missing":"unrecognised"})(),keyLength:(process.env.YOTION_SUPABASE_SECRET_KEY||"").length,keyHasWhitespace:/\\s/.test(process.env.YOTION_SUPABASE_SECRET_KEY||"")});return NextResponse.json({error:"We couldn't save your request. Please try again."},{status:503})}
 const origin=process.env.YOTION_SITE_URL||new URL(request.url).origin;
 const link=origin+"/demo/progress?token="+encodeURIComponent(token);
 const rows=[["Name",name],["School",school],["Email",email],["Business postcode",postcode],["Town or city",locality],["Teaching areas",areas.join(", ")],["Manual hourly price",manualHourlyPrice||""],["Automatic hourly price",automaticHourlyPrice||""],["Pricing notes",pricingNotes],["Website",site],["Lessons",lessons],["Website changes",websiteChanges],["Notes",extraNotes]].map(([k,v])=>"<tr><th style='text-align:left;padding:8px'>"+k+"</th><td style='padding:8px'>"+escapeHtml(v)+"</td></tr>").join("");
 let mailWarning=false;
 try{const messageId=await sendEmail(process.env.YOTION_ENQUIRY_TO||"andy@drivingschoolfinder.co.uk","Yotion demo request — "+school,"<h2>New demo request</h2><table>"+rows+"</table><p>Request ID: "+id+"</p>",email);console.info("Yotion admin email accepted by Resend",{requestId:id,messageId})}catch(error){mailWarning=true;console.error("Yotion admin notification failed",error)}
 try{const messageId=await sendEmail(email,"We've received your Yotion demo request","<p>Hello "+escapeHtml(name)+",</p><p>Thank you for requesting a personalised demonstration for "+escapeHtml(school)+". We'll review your request within one working day and aim to prepare your demo within two working days once we have the information needed.</p><p><a href='"+escapeHtml(link)+"'>View your private request progress</a></p><p>This link expires after seven days. Keep it private. If it expires, reply to this email to request a new link.</p><p>Yotion</p>");console.info("Yotion customer email accepted by Resend",{requestId:id,messageId})}catch(error){mailWarning=true;console.error("Yotion customer confirmation failed",error)}
 return NextResponse.json({ok:true,mailWarning});
}
