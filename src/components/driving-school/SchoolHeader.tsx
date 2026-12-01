"use client";
import {useId,useState} from "react";
import type {WebsiteConfig} from "../../lib/yotion-website-config";
export function SchoolHeader({config,onOpenAssistant}:{config:WebsiteConfig;onOpenAssistant?:()=>void}){
 const [open,setOpen]=useState(false);
 const navId=useId();
 const name=config.branding.schoolName;
 const words=name.trim().split(/\s+/);
 return <header><div className="wrap nav">
 <a className="logo school-brand" href="#home">{config.branding.logoUrl?<img src={config.branding.logoUrl} alt="" width={36} height={40}/>:<span className="school-icon" aria-hidden="true">{name.charAt(0).toLowerCase()}</span>}<span>{words.length>1?<>{words.slice(0,-1).join(" ")} <span>{words.at(-1)}</span></>:name}<small>YOUR CONFIDENCE. YOUR PACE.</small></span></a>
 <button type="button" className="site-menu-toggle" aria-expanded={open} aria-controls={navId} aria-label={open?"Close menu":"Open menu"} onClick={()=>setOpen(v=>!v)}><span/><span/><span/></button>
 <nav id={navId} className={"school-navigation"+(open?" is-open":"")} aria-label="Driving school" onKeyDown={e=>{if(e.key==="Escape")setOpen(false)}}>
 {[["#lessons","Lessons & prices"],["#instructor","Your instructor"],["#stories","Learner stories"],["#questions","FAQs"]].filter(([href])=>href!=="#stories"||config.reviews.items.length>0).map(([href,label])=><a key={href} className="nav-pill" href={href} onClick={()=>setOpen(false)}>{label}</a>)}
 {config.assistant.enabled&&onOpenAssistant&&<button type="button" className="nav-chat" onClick={()=>{setOpen(false);onOpenAssistant()}}>Ask {name.split(" ")[0]}</button>}
 <a className="nav-cta" href="#enquire" onClick={()=>setOpen(false)}>Contact Us</a>
 </nav></div></header>;
}
