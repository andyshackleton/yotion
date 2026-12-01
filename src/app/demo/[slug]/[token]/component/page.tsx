import {notFound} from "next/navigation";
import {createHash} from "node:crypto";
import {db} from "../../../../../lib/yotion-db";
import {isWebsiteConfig,type WebsiteConfig,starterWebsiteConfig} from "../../../../../lib/yotion-website-config";
import {DrivingSchoolTemplate} from "../../../../../components/driving-school/DrivingSchoolTemplate";
import {SampleEnquiry} from "../../../../sample-v2/SampleEnquiry";
import "../../../../../components/driving-school/legacy-design.css";
import "../../../../../components/driving-school/navigation.css";
export const dynamic="force-dynamic";
export const metadata={title:"Private website demonstration",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({params}:{params:Promise<{slug:string;token:string}>}){
 const {slug,token}=await params;
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||!/^[A-Za-z0-9_-]{32}$/.test(token))notFound();
 const {data:demo,error}=await db().rpc("yotion_get_website_demo",{p_slug:slug,p_access_hash:createHash("sha256").update(token).digest("hex")});
 if(error||!demo||demo.status==="published")notFound();
 const fallback=starterWebsiteConfig({schoolName:String(demo.school_name||""),colour:String(demo.theme||"green"),email:String(demo.contact_email||"")});
 fallback.hero.headline=String(demo.headline||fallback.hero.headline);
 fallback.hero.description=String(demo.introduction||fallback.hero.description);
 fallback.lessons.intro=String(demo.lesson_details||fallback.lessons.intro);
 fallback.teachingAreas.areas=String(demo.teaching_areas||"").split(/[,\n]/).map(x=>x.trim()).filter(Boolean);
 const config:WebsiteConfig=isWebsiteConfig(demo.config)?demo.config:fallback;
 const safeConfig:WebsiteConfig={...config,contact:{...config.contact,email:""},assistant:{...config.assistant,knowledge:config.assistant.knowledge?.filter(k=>k.approved),unansweredQuestions:undefined}};
 const authorize=(url?:string)=>url&&/^\/api\/website-media\/[0-9a-f-]{36}$/i.test(url)?url+"?"+new URLSearchParams({slug,token}).toString():url;
 safeConfig.hero={...safeConfig.hero,imageUrl:authorize(safeConfig.hero.imageUrl)};
 safeConfig.instructor={...safeConfig.instructor,photoUrl:authorize(safeConfig.instructor.photoUrl)};
 safeConfig.branding={...safeConfig.branding,logoUrl:authorize(safeConfig.branding.logoUrl)};
 return <><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap" precedence="school-fonts"/><DrivingSchoolTemplate config={safeConfig} form={<SampleEnquiry/>}/></>;
}
