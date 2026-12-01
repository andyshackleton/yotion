"use client";
import {useState,useEffect,useRef} from "react";
import {matchKnowledge,websiteKnowledge} from "../../lib/yotion-chat-knowledge";
import type {WebsiteConfig} from "../../lib/yotion-website-config";
export function WebsiteAssistant({config,open,onClose}:{config:WebsiteConfig;open:boolean;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [question,setQuestion]=useState("");
 const [messages,setMessages]=useState<{question:string;answer:string}[]>([]);
 useEffect(()=>{const d=dialog.current;if(open&&!d?.open)d?.showModal();else if(!open&&d?.open)d.close()},[open]);
 if(!config.assistant.enabled)return null;
 return <><button className="chat-launcher" type="button" aria-haspopup="dialog" aria-controls="chat-dialog" onClick={()=>{dialog.current?.showModal()}}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-8 8H5l-4 3 1.5-6A8 8 0 1 1 20 11.5Z"/></svg><span>Ask {config.branding.schoolName.split(" ")[0]}</span></button><dialog id="chat-dialog" ref={dialog} className="chat-dialog" onCancel={onClose} onClose={onClose} aria-label={"Ask "+config.branding.schoolName}>
 <div className="chat-header"><span className="chat-avatar" aria-hidden="true">{config.branding.schoolName.charAt(0).toLowerCase()}</span><div><h2>Ask {config.branding.schoolName.split(" ")[0]}</h2><p>Quick answers from this website</p></div><button type="button" onClick={()=>{dialog.current?.close();onClose()}} aria-label="Close assistant">×</button></div>
 <div className="chat-log" role="log" aria-live="polite"><div className="chat-message bot"><p>{config.assistant.welcomeMessage||"Ask a question about lessons, prices or teaching areas."}</p></div>{messages.map((m,i)=><div key={i} style={{display:"contents"}}><div className="chat-message user">{m.question}</div><div className="chat-message bot"><p>{m.answer}</p></div></div>)}</div>
 <form className="chat-composer" onSubmit={e=>{e.preventDefault();if(!question.trim())return;const result=matchKnowledge(question,websiteKnowledge(config));setMessages(m=>[...m,{question,answer:result.entry?.answer||config.assistant.fallbackMessage||"Please contact the instructor to confirm."}]);setQuestion("")}}><label className="sr-only" htmlFor="chat-message">Your question</label><input id="chat-message" placeholder="Ask about prices, areas, lessons…" value={question} maxLength={500} onChange={e=>setQuestion(e.target.value)}/><button type="submit" aria-label="Send question">↑</button></form><div className="chat-bottom"><span>Website FAQ assistant · No live availability</span><button type="button" onClick={()=>setMessages([])}>Start again</button></div>
 </dialog></>;
}
