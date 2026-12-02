import {resolveMediaMetadata} from "../../../lib/yotion-media-metadata";
import {headers} from "next/headers";
import {notFound} from "next/navigation";
import {db} from "../../../lib/yotion-db";
import {starterWebsiteConfig,isWebsiteConfig,type WebsiteConfig} from "../../../lib/yotion-website-config";
import {DrivingSchoolTemplate} from "../../../components/driving-school/DrivingSchoolTemplate";
import {SchoolEnquiryForm} from "../../../components/driving-school/SchoolEnquiryForm";
import "../../../components/driving-school/legacy-design.css";
import "../../../components/driving-school/navigation.css";
export const dynamic="force-dynamic";
export const metadata={title:"Driving school",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page(){
 if(process.env.YOTION_COMPONENT_LIVE_ENABLED!=="true")notFound();
 const hostname=((await headers()).get("host")||"").split(":")[0].toLowerCase();
 if(!/^(?!www\.|sample\.|demo\.)[a-z0-9-]+\.yotion\.co\.uk$/.test(hostname))notFound();
 const {data:website,error}=await db().rpc("yotion_resolve_published_website_domain",{p_hostname:hostname});
 if(error)return <main>Website temporarily unavailable.</main>;
 if(!website)notFound();
 const fallback=starterWebsiteConfig({schoolName:String(website.school_name||""),colour:String(website.theme||"green"),email:String(website.contact_email||"")});
 fallback.hero.headline=String(website.headline||fallback.hero.headline);
 fallback.hero.description=String(website.introduction||fallback.hero.description);
 fallback.lessons.intro=String(website.lesson_details||fallback.lessons.intro);
 fallback.teachingAreas.areas=String(website.teaching_areas||"").split(/[,\n]/).map(x=>x.trim()).filter(Boolean);
 const config:WebsiteConfig=isWebsiteConfig(website.config)?{...website.config,branding:{...website.config.branding,...fallback.branding}}:fallback;
 const resolvedConfig=await resolveMediaMetadata(config,String(website.id));
 const safeConfig:WebsiteConfig={...resolvedConfig,contact:{...config.contact,email:""},assistant:{...config.assistant,enabled:false,knowledge:[],unansweredQuestions:undefined}};
 return <><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap" precedence="school-fonts"/><DrivingSchoolTemplate config={safeConfig} form={<SchoolEnquiryForm live/>}/></>;
}
