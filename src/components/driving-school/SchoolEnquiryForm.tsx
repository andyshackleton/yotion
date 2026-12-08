"use client";
import {useEffect,useRef,useState} from "react";
import {applyWeeklyAvailability} from "../../lib/yotion-weekly-availability";
const source=applyWeeklyAvailability('<html><head></head><body><div><label for="time">Preferred time</label><select id="time"></select></div></div></body></html>');
const markup=source.match(/<fieldset class="weekly-availability"[\s\S]*?<\/fieldset>/)?.[0]??"";
const css=source.match(/<style>([\s\S]*?)<\/style>/)?.[1]??"";
const script=source.match(/<script>([\s\S]*?)<\/script>/)?.[1]??"";
export function SchoolEnquiryForm({live=false}:{live?:boolean}){
 const root=useRef<HTMLDivElement>(null);
 const [result,setResult]=useState("");
 const [sending,setSending]=useState(false);
 const [sent,setSent]=useState(false);
 const confirmation=useRef<HTMLElement>(null);
 useEffect(()=>{if(sent)confirmation.current?.focus()},[sent]);
 const [status,setStatus]=useState("");
 useEffect(()=>{const el=root.current;if(!el||sent)return;el.innerHTML=markup;const node=document.createElement("script");node.textContent=script;el.appendChild(node);return()=>{el.replaceChildren()}},[sent]);
 if(live&&sent)return <section ref={confirmation} tabIndex={-1} className="form-card" role="status" style={{textAlign:"center",padding:"36px 24px"}}><svg width="54" height="54" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="m14 24 7 7 14-15" strokeLinecap="round" strokeLinejoin="round"/></svg><h3 style={{margin:"16px 0 8px"}}>Thank you for your enquiry</h3><p>Your enquiry has been submitted.</p><p>The driving school can respond using the email address you provided. An enquiry does not reserve a lesson.</p><a href="#home" className="btn">Back to home</a><p><button type="button" onClick={()=>{setSent(false);setStatus("")}} style={{background:"none",border:0,textDecoration:"underline",color:"inherit",cursor:"pointer",font:"inherit"}}>Send another enquiry</button></p></section>;
 return <form className="form-card" id="sample-form" onSubmit={async e=>{e.preventDefault();if(sending)return;const f=e.currentTarget;const data=new FormData(f);if(live){setSending(true);setStatus("Sending your enquiry…");try{const response=await fetch("/api/website-enquiry",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({"learner-name":data.get("name"),"learner-email":data.get("email"),pickup:data.get("pickup"),experience:data.get("experience"),time:f.querySelector<HTMLInputElement>("#time")?.value||"","learner-notes":data.get("notes"),"enquiry-website":data.get("enquiry-website")})});if(!response.ok||(await response.json()).ok!==true)throw Error("Delivery failed");setSent(true);setStatus("");}catch{setStatus("We couldn’t send your enquiry. Please try again.");}finally{setSending(false)}return;}setResult(["Name: "+data.get("name"),"Email: "+data.get("email"),"Pickup: "+data.get("pickup"),"Experience: "+data.get("experience"),"Preferred times: "+(f.querySelector<HTMLInputElement>("#time")?.value||"Not specified"),"Notes: "+data.get("notes")].join("\n"))}}>
 <style>{css}</style><h3>Tell us what would work.</h3><p className="fine">No payment or account needed.</p>
 <label htmlFor="learner-name">Your name</label><input id="learner-name" name="name" required placeholder="Demo learner"/>
 <label htmlFor="learner-email">Email address</label><input id="learner-email" name="email" required type="email" placeholder="learner@example.com"/>
 <label htmlFor="pickup">Pickup area</label><input id="pickup" name="pickup" required placeholder="e.g. Aintree"/>
 <label htmlFor="experience">Your experience</label><select id="experience" name="experience"><option>Complete beginner</option><option>Some lessons</option><option>Returning to driving</option></select>
 <div ref={root}/><label htmlFor="learner-notes">Anything that would help you feel comfortable? (optional)</label><textarea id="learner-notes" name="notes" rows={3} maxLength={1000} placeholder="e.g. a nervous beginner, or returning after a break"/>
 <label className="check"><input type="checkbox" required/><span>{live?"I agree to this driving school using my details to respond to my enquiry.":"I understand this demo does not send an enquiry or book a lesson."}</span></label>{live&&<div hidden><label htmlFor="enquiry-website">Leave this blank</label><input id="enquiry-website" name="enquiry-website" tabIndex={-1} autoComplete="off"/></div>}<button className="btn full" disabled={sending}>{"Send enquiry"} <span className="cta-arrow" aria-hidden="true">→</span></button>
 {live&&<p role="status" aria-live="polite">{status}</p>}{result&&<section aria-live="polite"><h3>Your example enquiry</h3><pre style={{whiteSpace:"pre-wrap"}}>{result}</pre><button type="button" onClick={()=>navigator.clipboard.writeText(result)}>Copy enquiry</button></section>}</form>;
}
