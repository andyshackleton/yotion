"use client";
import {useEffect,useRef,useState} from "react";
import {applyWeeklyAvailability} from "../../lib/yotion-weekly-availability";
const source=applyWeeklyAvailability('<html><head></head><body><div><label for="time">Preferred time</label><select id="time"></select></div></div></body></html>');
const markup=source.match(/<fieldset class="weekly-availability"[\s\S]*?<\/fieldset>/)?.[0]??"";
const css=source.match(/<style>([\s\S]*?)<\/style>/)?.[1]??"";
const script=source.match(/<script>([\s\S]*?)<\/script>/)?.[1]??"";
export function SampleEnquiry(){
 const root=useRef<HTMLDivElement>(null);
 const [result,setResult]=useState("");
 useEffect(()=>{const el=root.current;if(!el)return;el.innerHTML=markup;const node=document.createElement("script");node.textContent=script;el.appendChild(node);return()=>{el.replaceChildren()}},[]);
 return <form className="form-card" id="sample-form" onSubmit={e=>{e.preventDefault();const f=e.currentTarget;const data=new FormData(f);setResult(["Name: "+data.get("name"),"Email: "+data.get("email"),"Pickup: "+data.get("pickup"),"Experience: "+data.get("experience"),"Preferred times: "+(f.querySelector<HTMLInputElement>("#time")?.value||"Not specified"),"Notes: "+data.get("notes")].join("\n"))}}>
 <style>{css}</style><h3>Tell us what would work.</h3><p className="fine">No payment or account needed.</p>
 <label htmlFor="learner-name">Your name</label><input id="learner-name" name="name" required placeholder="Demo learner"/>
 <label htmlFor="learner-email">Email address</label><input id="learner-email" name="email" required type="email" placeholder="learner@example.com"/>
 <label htmlFor="pickup">Pickup area</label><input id="pickup" name="pickup" required placeholder="e.g. Aintree"/>
 <label htmlFor="experience">Your experience</label><select id="experience" name="experience"><option>Complete beginner</option><option>Some lessons</option><option>Returning to driving</option></select>
 <div ref={root}/><label htmlFor="learner-notes">Anything that would help you feel comfortable? (optional)</label><textarea id="learner-notes" name="notes" rows={3} maxLength={1000} placeholder="e.g. a nervous beginner, or returning after a break"/>
 <label className="check"><input type="checkbox" required/><span>I understand this demo does not send an enquiry or book a lesson.</span></label><button className="btn full">Review my enquiry <span className="cta-arrow" aria-hidden="true">→</span></button>
 {result&&<section aria-live="polite"><h3>Your example enquiry</h3><pre style={{whiteSpace:"pre-wrap"}}>{result}</pre><button type="button" onClick={()=>navigator.clipboard.writeText(result)}>Copy enquiry</button></section>}</form>;
}
