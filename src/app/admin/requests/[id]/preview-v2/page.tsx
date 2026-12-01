import {redirect,notFound} from "next/navigation";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {db} from "../../../../../lib/yotion-db";
import {starterWebsiteConfig,isWebsiteConfig,type WebsiteConfig} from "../../../../../lib/yotion-website-config";
import {DrivingSchoolTemplate} from "../../../../../components/driving-school/DrivingSchoolTemplate";
import "../../../../../components/driving-school/legacy-design.css";
import "../../../../../components/driving-school/navigation.css";
export const dynamic="force-dynamic";
export const metadata={title:"Website preview | Yotion",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())redirect("/admin/login");
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const {data:website,error}=await db().rpc("yotion_admin_get_website_demo",{p_request_id:id});
 if(error)return <main>Website preview temporarily unavailable.</main>;
 if(!website)notFound();
 const fallback=starterWebsiteConfig({schoolName:String(website.school_name||""),colour:String(website.theme||"green"),email:String(website.contact_email||"")});
 fallback.hero.headline=String(website.headline||fallback.hero.headline);
 fallback.hero.description=String(website.introduction||fallback.hero.description);
 fallback.lessons.intro=String(website.lesson_details||fallback.lessons.intro);
 fallback.teachingAreas.areas=String(website.teaching_areas||"").split(/[,\n]/).map((x:string)=>x.trim()).filter(Boolean);
 const config:WebsiteConfig=isWebsiteConfig(website.config)?website.config:fallback;
 // Do not serialize the private enquiry destination or unapproved assistant knowledge.
 const safeConfig={...config,contact:{...config.contact,email:""},assistant:{...config.assistant,knowledge:config.assistant.knowledge?.filter(k=>k.approved),unansweredQuestions:undefined}};
 return <><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap" precedence="school-fonts"/><DrivingSchoolTemplate config={safeConfig} form={<div className="form-card"><h3>Enquiry form preview</h3><p>Enquiry delivery is disabled in this administrator preview.</p><label>Your name<input disabled placeholder="Learner name"/></label><label>Email address<input disabled type="email" placeholder="learner@example.com"/></label><label>Pickup area<input disabled placeholder="Pickup area"/></label><button className="btn full" disabled>Send enquiry <span className="cta-arrow" aria-hidden="true">→</span></button></div>}/></>;
}
