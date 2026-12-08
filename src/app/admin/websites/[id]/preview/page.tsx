import {customerContent} from "../../../../../lib/yotion-illustrative-content";
import {getWebsite} from "../../../../../lib/yotion-website-repository";
import {resolveMediaMetadata} from "../../../../../lib/yotion-media-metadata";
import {redirect,notFound} from "next/navigation";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {loadCustomerReconciliation} from "../../../../../lib/yotion-admin-customer-reconciliation";
import {starterWebsiteConfig,isWebsiteConfig,type WebsiteConfig} from "../../../../../lib/yotion-website-config";
import {ReactivePreview} from "./ReactivePreview";
import "../../../../../components/driving-school/legacy-design.css";
import "../../../../../components/driving-school/navigation.css";
import "./textured-hero.css";
export const dynamic="force-dynamic";
export const metadata={title:"Website preview | Yotion",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{reconciliation?:string;hero?:string}>}){
 if(!await isAdmin())redirect("/admin/login");
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const website=await getWebsite(id);
 if(!website)notFound();
 const fallback=starterWebsiteConfig({schoolName:String(website.school_name||""),colour:String(website.theme||"green"),email:String(website.contact_email||"")});
 fallback.hero.headline=String(website.headline||fallback.hero.headline);
 fallback.hero.description=String(website.introduction||fallback.hero.description);
 fallback.lessons.intro=String(website.lesson_details||fallback.lessons.intro);
 fallback.teachingAreas.areas=String(website.teaching_areas||"").split(/[,\n]/).map((x:string)=>x.trim()).filter(Boolean);
 const query=await searchParams;
 const proposed=query.reconciliation==="1";
 const texturedHero=!proposed&&query.hero==="textured";
 const reconciliation=proposed?await loadCustomerReconciliation(id):null;
 if(proposed&&!reconciliation)notFound();
 const config:WebsiteConfig=reconciliation?reconciliation.proposal.config:isWebsiteConfig(website.config)?website.config:fallback;
 // Do not serialize the private enquiry destination or unapproved assistant knowledge.
 const resolvedConfig=await resolveMediaMetadata(customerContent(config,!proposed),String(website.id));
 const safeConfig={...resolvedConfig,contact:{...config.contact,email:""},assistant:{...config.assistant,knowledge:config.assistant.knowledge?.filter(k=>k.approved),unansweredQuestions:undefined}};
 return <><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap" precedence="school-fonts"/>{proposed&&<div role="status" style={{padding:"12px 20px",background:"#205d4e",color:"white",textAlign:"center"}}>Proposed reconciliation preview — no changes saved. <a style={{color:"white",textDecoration:"underline"}} href={"/admin/websites/"+id+"/reconciliation"}>Return to review</a></div>}{texturedHero&&<div className="hero-preview-notice" role="status">Textured hero preview <a href={"/admin/websites/"+id+"/preview"}>View current design</a></div>}<ReactivePreview texturedHero={texturedHero} initialConfig={safeConfig} requestId={id} readOnly={proposed}/></>;
}
