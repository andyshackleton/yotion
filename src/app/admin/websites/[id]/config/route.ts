import {publicationContentIssues} from "../../../../../lib/yotion-publication-readiness";
import {customerContent,isIllustrativeReview} from "../../../../../lib/yotion-illustrative-content";
import {assessImagePlacement} from "../../../../../lib/yotion-image-placements";
import {getSharedMedia} from "../../../../../lib/yotion-shared-media-repository";
import {sharedMediaId} from "../../../../../lib/yotion-shared-school-media";
import {isSharedSchoolMedia} from "../../../../../lib/yotion-shared-school-media";
import {getMedia} from "../../../../../lib/yotion-media-repository";
import {getWebsite,saveWebsite} from "../../../../../lib/yotion-website-repository";
import {resolveMediaMetadata} from "../../../../../lib/yotion-media-metadata";
import {randomUUID} from "node:crypto";
import {isSameOriginPost} from "../../../../../lib/yotion-admin-csrf";
import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {db} from "../../../../../lib/yotion-db";
import {BRAND_COLOURS,type WebsiteConfig,starterWebsiteConfig,isWebsiteConfig,socialProfileUrl,workingHoursSource} from "../../../../../lib/yotion-website-config";
export const dynamic="force-dynamic";
function back(request: NextRequest, id: string, result: string) {
 const mode = request.nextUrl.searchParams.get("return");
 if (mode === "preview") return new NextResponse("Preview unavailable. Check the edited fields.", {status:422});
 const url = new URL("/admin/websites/" + id + "/website", request.url);
 url.searchParams.set("config", result);
 return NextResponse.redirect(url, 303);
}
const value=(f:FormData,k:string,max:number)=>String(f.get(k)||"").trim().slice(0,max);
const lines=(s:string)=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await context.params;if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Invalid request",{status:400});
 try{
  const f=await request.formData();
  const website=await getWebsite(id);
  if(!website)return back(request,id,"missing");
  const original:WebsiteConfig=isWebsiteConfig(website.config)?website.config:starterWebsiteConfig({schoolName:website.school_name,colour:website.theme,email:website.contact_email});
  const config=customerContent(original);
  if(f.has("display_name")) {
   const displayName=value(f,"display_name",140);
   if(!displayName)return back(request,id,"invalid");
   config.branding.schoolName=displayName;
   config.hero.customIntro=true;
   if(f.has("assistant_display_name") || f.has("assistant_cta")){
    config.assistant.displayName=value(f,f.has("assistant_display_name")?"assistant_display_name":"assistant_cta",60)||undefined;
    delete config.hero.assistantCtaLabel;
   }
   config.lessons.cardLayout=true;
  }
  if(f.has("website_colour")){
   const selected=value(f,"website_colour",20);
   const colour=BRAND_COLOURS.find(option=>option===selected);
   if(colour){
    config.branding.colour=colour;
    delete config.branding.customColourHex;
   }else if(selected!=="custom"||!original.branding.customColourHex)return back(request,id,"invalid");
  }
  config.hero.eyebrow=value(f,"eyebrow",100);
  config.hero.headline=value(f,"headline",180);
  config.hero.headlineAccent=value(f,"headline_accent",180);
  config.hero.description=value(f,"intro",config.hero.customIntro ? 1800 : 600);
  config.hero.primaryCtaLabel=value(f,"cta",70);
  config.lessons.heading=value(f,"lessons_heading",100);
  if(f.has("lessons_intro"))config.lessons.intro=value(f,"lessons_intro",1200);
  else if(f.has("display_name"))config.lessons.intro="";
  config.lessons.items=lines(value(f,"lessons",3500)).slice(0,15).map((line,i)=>{const [title,price,description,priceNote]=line.split("|").map(x=>x.trim());return{id:original.lessons.items[i]?.id||randomUUID(),title:(title||"Lesson").slice(0,100),price:(price||"").slice(0,50),description:(description||"").slice(0,500),priceNote:priceNote?.slice(0,250)}});
  if(f.has("instructor_name"))config.instructor.name=value(f,"instructor_name",100);
  config.instructor.heading=value(f,"instructor_heading",100);
  config.instructor.biography=value(f,"biography",1800);
  config.instructor.profileNoteHeading=value(f,"profile_note_heading",120);
  config.instructor.profileNote=value(f,"profile_note",1200);
  for(const field of ["instructor_photo_url","hero_image_url","logo_url"] as const){
   if(!f.has(field))continue;
   const url=value(f,field,1500);
   const placement=field==="hero_image_url"?"hero":field==="instructor_photo_url"?"instructor":null;
   const previous=field==="hero_image_url"?original.hero.imageUrl:field==="instructor_photo_url"?original.instructor.photoUrl:original.branding.logoUrl;
   const changed=url!==(previous||"");
   const match=url.match(/^\/api\/website-media\/([0-9a-f-]{36})$/i);
   if(match){
    const media=await getMedia(match[1]);
    if(!media||media.website_id!==website.id||media.publication_status!=="approved")return back(request,id,"invalid");
    if(changed&&placement&&assessImagePlacement(placement,media.width,media.height)!=="suitable")return back(request,id,"invalid");
   }else if(sharedMediaId(url)){const asset=await getSharedMedia(sharedMediaId(url)!);if(field==="logo_url"||asset?.publication_status!=="approved")return back(request,id,"invalid");if(changed&&placement&&assessImagePlacement(placement,asset.width,asset.height)!=="suitable")return back(request,id,"invalid");}else if(isSharedSchoolMedia(url)){if(field==="logo_url"||(changed&&placement==="instructor"))return back(request,id,"invalid");}else if(url&&(changed||!/^https:\/\/[^\s]+$/i.test(url)))return back(request,id,"invalid");
   if(field==="instructor_photo_url")config.instructor.photoUrl=url||undefined;
   if(field==="hero_image_url")config.hero.imageUrl=url||undefined;
   if(field==="logo_url")config.branding.logoUrl=url||undefined;
  }
  config.teachingAreas.heading=value(f,"areas_heading",100);
  config.teachingAreas.areas=lines(value(f,"areas",1200)).slice(0,40);
  config.teachingAreas.schedule=value(f,"teaching_schedule",600);
  if(f.has("schedule_intro")){config.teachingAreas.scheduleIntro=value(f,"schedule_intro",250);config.teachingAreas.scheduleIntroSource=workingHoursSource(config.teachingAreas.workingHours);}
  if(f.has("announcement"))config.announcement=value(f,"announcement",240)||undefined;
  if(f.has("footer_description"))config.footer={...config.footer,description:value(f,"footer_description",120)};
  if(f.has("footer_credit")){
   const credit=f.get("footer_credit");
   if(credit!=="show"&&credit!=="hide")return back(request,id,"invalid");
   config.footer={description:"",...config.footer,showYotionCredit:credit==="show"};
  }
  if(f.has("seo_title")&&f.has("seo_description"))config.seo={...config.seo,title:value(f,"seo_title",70),description:value(f,"seo_description",160)};
  config.reviews.heading=value(f,"reviews_heading",180);
  const reviewPermissions=new Set(f.getAll("review_permission").map(String));
  config.reviews.items=lines(value(f,"reviews",2500)).slice(0,12).map((line,i)=>{const [quote,attribution,theme,milestone,passDate,provenance]=line.split("|").map(x=>x.trim());return{id:String(i+1),quote:(quote||"").slice(0,600),attribution:(attribution||"").slice(0,100),theme:theme?.slice(0,60),milestone:milestone?.slice(0,100),passDate:passDate?.slice(0,60),permissionConfirmed:provenance!=="illustrative"&&!!quote&&!!attribution&&quote.length<=600&&attribution.length<=100&&reviewPermissions.has(JSON.stringify([quote,attribution])),illustrative:provenance==="illustrative"||original.reviews.items.some(r=>isIllustrativeReview(r)&&(r.quote===quote||r.attribution===attribution))}});
  config.faq.heading=value(f,"faq_heading",100);
  config.faq.items=lines(value(f,"faq",3500)).slice(0,20).map((line,i)=>{const [question,answer]=line.split("|").map(x=>x.trim());return{id:original.faq.items.find(x=>x.question===question)?.id||randomUUID(),question:(question||"").slice(0,250),answer:(answer||"").slice(0,700)}});
  if(f.has("knowledge_topic")){const topics=f.getAll("knowledge_topic").map(x=>String(x).trim());
  const questions=f.getAll("knowledge_question").map(x=>String(x).trim());
  const answers=f.getAll("knowledge_answer").map(x=>String(x).trim());
  const ids=f.getAll("knowledge_id").map(x=>String(x).trim());
  if(topics.length!==questions.length||questions.length!==answers.length||answers.length!==ids.length||topics.length>60)return back(request,id,"invalid");
  const knowledge=[];
  const seenIds=new Set<string>();
  for(let i=0;i<topics.length;i++){
   if(!topics[i]&&!questions[i]&&!answers[i])continue;
   if(!topics[i]||!questions[i]||(f.has("knowledge_approved_"+i)&&!answers[i])||topics[i].length>100||questions[i].length>250||answers[i].length>1200)return back(request,id,"invalid");
   const entryId=ids[i]&&!seenIds.has(ids[i])?ids[i]:randomUUID();
   seenIds.add(entryId);
   knowledge.push({id:entryId,topic:topics[i],question:questions[i],answer:answers[i],approved:f.has("knowledge_approved_"+i)});
  }
  config.assistant.knowledge=knowledge;}
  if(f.has("assistant_gaps"))config.assistant.unansweredQuestions=[...new Set(lines(value(f,"assistant_gaps",6000)).slice(0,50).map(x=>x.slice(0,250)))];
  if(f.has("assistant_welcome"))config.assistant.welcomeMessage=value(f,"assistant_welcome",300);
  if(f.has("assistant_fallback"))config.assistant.fallbackMessage=value(f,"assistant_fallback",500)||"I don’t have a confirmed answer to that question. Please use the enquiry form to ask the instructor.";
  if(f.has("response_time"))config.contact.responseTime=value(f,"response_time",160);
  config.contact.heading=value(f,"contact_heading",100);
  config.contact.description=value(f,"contact_intro",600);
  config.contact.email=value(f,"contact_email",250);
  if(f.has("facebook_url")&&f.has("instagram_url")){
   const socials={...config.contact.socials,facebook:value(f,"facebook_url",1500),instagram:value(f,"instagram_url",1500)};
   if(f.has("youtube_url"))socials.youtube=value(f,"youtube_url",1500);
   if(f.has("tiktok_url"))socials.tiktok=value(f,"tiktok_url",1500);
   if(f.has("x_url"))socials.x=value(f,"x_url",1500);
   for(const [platform,link] of Object.entries(socials)){
    if(link&&!socialProfileUrl(platform,link))return back(request,id,"invalid");
   }
   config.contact.socials=socials;
  }
  if(!config.hero.headline||(config.contact.email&&!config.contact.email.includes("@"))||(website.status==="published"&&!config.contact.email))return back(request,id,"invalid");
  if(request.nextUrl.searchParams.get("return")==="preview") {
   const resolved=await resolveMediaMetadata(customerContent(config,true),id);
   const safeConfig:WebsiteConfig={...resolved,contact:{...config.contact,email:""},assistant:{...config.assistant,knowledge:config.assistant.knowledge?.filter(k=>k.approved),unansweredQuestions:undefined}};
   return NextResponse.json(safeConfig,{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
  }
  if(website.status==="published"&&publicationContentIssues(customerContent(config)).length)return back(request,id,"invalid");
  if(!await saveWebsite(id,customerContent(config)))throw Error("Save failed");
  return back(request,id,"saved");
 }catch(e){console.error("Yotion website config save failed",e);return back(request,id,"failed")}
}
