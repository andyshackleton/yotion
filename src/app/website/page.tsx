import {customerContent} from "../../lib/yotion-illustrative-content";
import {resolveMediaMetadata} from "../../lib/yotion-media-metadata";
import {cache} from "react";
import type {Metadata} from "next";
import {headers} from "next/headers";
import {notFound,permanentRedirect} from "next/navigation";
import {db} from "../../lib/yotion-db";
import {starterWebsiteConfig,isWebsiteConfig,type WebsiteConfig} from "../../lib/yotion-website-config";
import {DrivingSchoolTemplate} from "../../components/driving-school/DrivingSchoolTemplate";
import {SchoolEnquiryForm} from "../../components/driving-school/SchoolEnquiryForm";
import "../../components/driving-school/legacy-design.css";
import "../../components/driving-school/navigation.css";
export const dynamic="force-dynamic";
const resolveWebsite=cache(async()=>{
 const hostname=((await headers()).get("host")||"").split(":")[0].toLowerCase();
 if(!/^([a-z0-9-]+[.])+[a-z]{2,63}$/.test(hostname)||["yotion.co.uk","www.yotion.co.uk","sample.yotion.co.uk","demo.yotion.co.uk"].includes(hostname)||hostname.endsWith(".vercel.app"))notFound();
 return db().rpc("yotion_resolve_published_website_domain",{p_hostname:hostname});
});
export async function generateMetadata():Promise<Metadata>{
 const {data:website,error}=await resolveWebsite();
 const config=isWebsiteConfig(website?.config)?website.config:undefined;
 return {title:{absolute:!error&&(config?.seo?.title?.trim()||String(website?.school_name||"").trim())||"Driving school"},description:!error?config?.seo?.description?.trim()||undefined:undefined,robots:{index:false,follow:false},referrer:"no-referrer"};
}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {data:website,error}=await resolveWebsite();
 if(error)return <main>Website temporarily unavailable.</main>;
 if(!website)notFound();
 const host=((await headers()).get("host")||"").split(":")[0].toLowerCase();
 const primary=website.primary_hostname;
 if(typeof primary==="string"&&/^([a-z0-9-]+[.])+[a-z]{2,63}$/.test(primary)&&primary!==host){
  const target=new URL("https://"+primary+"/");
  for(const [key,value] of Object.entries(await searchParams))for(const item of Array.isArray(value)?value:value===undefined?[]:[value])target.searchParams.append(key,item);
  permanentRedirect(target.toString());
 }
 const fallback=starterWebsiteConfig({schoolName:String(website.school_name||""),colour:String(website.theme||"green"),email:String(website.contact_email||"")});
 fallback.hero.headline=String(website.headline||fallback.hero.headline);
 fallback.hero.description=String(website.introduction||fallback.hero.description);
 fallback.lessons.intro=String(website.lesson_details||fallback.lessons.intro);
 fallback.teachingAreas.areas=String(website.teaching_areas||"").split(/[,\n]/).map(x=>x.trim()).filter(Boolean);
 const config:WebsiteConfig=isWebsiteConfig(website.config)?website.config:fallback;
 const resolvedConfig=await resolveMediaMetadata(customerContent(config,false),String(website.id));
 const entitlement=await db().rpc("yotion_website_managed_entitlement",{p_website_id:String(website.id)});
 const managed=!entitlement.error&&entitlement.data===true;
 const safeConfig:WebsiteConfig={...resolvedConfig,contact:{...config.contact,email:""},assistant:{...config.assistant,enabled:managed&&config.assistant.enabled,knowledge:managed?(config.assistant.knowledge||[]).filter(x=>x.approved).map(x=>({question:x.question,answer:x.answer,topic:x.topic,approved:true} as typeof x)):[],unansweredQuestions:undefined}};
 return <><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap" precedence="school-fonts"/><DrivingSchoolTemplate config={safeConfig} form={<SchoolEnquiryForm live/>}/></>;
}
