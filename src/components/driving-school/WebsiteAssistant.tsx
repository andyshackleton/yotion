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
 return <dialog ref={dialog} className="chat-dialog" onCancel={onClose} onClose={onClose} aria-label={"Ask "+config.branding.schoolName}>
 <header><h2>Ask {config.branding.schoolName}</h2><button type="button" onClick={onClose} aria-label="Close assistant">×</button></header>
 <p>{config.assistant.welcomeMessage||"Ask a question about lessons, prices or teaching areas."}</p>
 <div aria-live="polite">{messages.map((m,i)=><div key={i}><strong>{m.question}</strong><p>{m.answer}</p></div>)}</div>
 <form onSubmit={e=>{e.preventDefault();if(!question.trim())return;const result=matchKnowledge(question,websiteKnowledge(config));setMessages(m=>[...m,{question,answer:result.entry?.answer||config.assistant.fallbackMessage||"Please contact the instructor to confirm."}]);setQuestion("")}}><label>Your question<input value={question} maxLength={500} onChange={e=>setQuestion(e.target.value)}/></label><button className="btn">Ask</button></form><button type="button" onClick={()=>setMessages([])}>Start again</button>
 </dialog>;
}
