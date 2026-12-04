"use client";
import {useState,useEffect,useRef} from "react";
import {matchKnowledge,websiteKnowledge} from "../../lib/yotion-chat-knowledge";
import type {WebsiteConfig} from "../../lib/yotion-website-config";
export function WebsiteAssistant({config,open,onClose}:{config:WebsiteConfig;open:boolean;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [question,setQuestion]=useState("");
 const [messages,setMessages]=useState<{question:string;answer:string}[]>([]);
 useEffect(()=>{const d=dialog.current;if(open&&!d?.open)d?.showModal();else if(!open&&d?.open)d.close()},[open]);
 const name=config.branding.schoolName.split(" ")[0];
 const suggestions=["How much are lessons?","Where do you teach?","I am a nervous beginner","When can I learn?"];
 const ask=(raw:string)=>{
 const q=raw.trim();if(!q)return;
 const entries=websiteKnowledge(config);
 const preferred=q===suggestions[0]?"How much do driving lessons cost?":q===suggestions[1]?"Which areas do you cover?":q===suggestions[2]?"I'm nervous about learning to drive. Can you help?":q===suggestions[3]?"Do you offer evening or weekend lessons?":q;
 const legacy=q===suggestions[0]?"What lessons do you offer?":q===suggestions[2]?"I'm nervous. Can I take things slowly?":q;
 const mapped=matchKnowledge(preferred,entries).entry?preferred:legacy;
 const result=matchKnowledge(mapped,entries);
 const schedule=config.teachingAreas.scheduleIntro||config.teachingAreas.schedule;
 const answer=result.entry?.answer||(q===suggestions[3]?(schedule?schedule+(config.teachingAreas.workingHoursIllustrative?" These are illustrative teaching hours, not confirmed availability.":" These are typical teaching times, not confirmed available slots."):"Please contact the instructor to discuss suitable lesson times."):config.assistant.fallbackMessage||"Please contact the instructor to confirm.");
 setMessages(m=>[...m,{question:q,answer}]);setQuestion("");
 };
 useEffect(()=>{const log=dialog.current?.querySelector(".chat-log");if(log)log.scrollTop=log.scrollHeight},[messages]);
 if(!config.assistant.enabled)return null;
 return <><button className="chat-launcher" type="button" aria-haspopup="dialog" aria-controls="chat-dialog" onClick={()=>{if(!dialog.current?.open)dialog.current?.showModal()}}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-8 8H5l-4 3 1.5-6A8 8 0 1 1 20 11.5Z"/></svg><span>Ask {config.branding.schoolName.split(" ")[0]}</span></button><dialog id="chat-dialog" ref={dialog} className="chat-dialog" onCancel={onClose} onClose={onClose} aria-label={"Ask "+config.branding.schoolName}>
 <div className="chat-header"><span className="chat-avatar" aria-hidden="true">{config.branding.schoolName.charAt(0).toLowerCase()}</span><div><h2>Ask {config.branding.schoolName.split(" ")[0]}</h2><p>Quick answers from this website</p></div><button type="button" className="chat-close" onClick={()=>{dialog.current?.close();onClose()}} aria-label="Close assistant">×</button></div>
 <div className="chat-log" role="log" aria-live="polite"><div className="chat-message bot"><p>{config.assistant.welcomeMessage||("Hi, I’m the "+name+" website assistant. Ask me about lesson prices, teaching areas or getting started. I use the information on this site and can’t check live slots or book lessons.")}</p></div>{messages.map((m,i)=><div key={i} style={{display:"contents"}}><div className="chat-message user">{m.question}</div><div className="chat-message bot"><p>{m.answer}</p></div></div>)}</div>
 <div className="chat-suggestions" aria-label="Suggested questions">{suggestions.map(q=><button key={q} type="button" onClick={()=>ask(q)}>{q}</button>)}</div>
 <form className="chat-composer" onSubmit={e=>{e.preventDefault();ask(question)}}><label className="sr-only" htmlFor="chat-message">Your question</label><input id="chat-message" placeholder="Ask about prices, areas, lessons…" value={question} maxLength={500} onChange={e=>setQuestion(e.target.value)}/><button type="submit" aria-label="Send question">↑</button></form><div className="chat-bottom"><span>Website FAQ assistant · No live availability</span><button type="button" onClick={()=>{setMessages([]);setQuestion("")}}>Start again</button></div>
 </dialog></>;
}
