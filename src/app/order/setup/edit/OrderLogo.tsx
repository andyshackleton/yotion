"use client";
import {SetupImage} from "./SetupImage";
import {useEffect,useState,useRef} from "react";
type Logo={id:string;category:string;filename:string;aiPermission:boolean;imported:boolean};
export function OrderLogo({token,onBusy}:{token:string;onBusy:(busy:boolean)=>void}){
 const endpoint="/order/setup/media?key="+encodeURIComponent(token);
 const [logo,setLogo]=useState<Logo|null>(null),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[permission,setPermission]=useState(false),[ai,setAi]=useState(false);
 const running=useRef(false);
 async function refresh(){const r=await fetch(endpoint,{cache:"no-store"});if(!r.ok||!r.headers.get("content-type")?.includes("application/json"))throw Error("Your logo could not be loaded. Please try again.");const assets:Logo[]=await r.json();setLogo(assets.find(a=>a.category==="logo")??null);setLoaded(true);}
 useEffect(()=>{refresh().catch(e=>setError(e.message));},[endpoint]);
 async function perform(form:FormData){if(running.current)return;running.current=true;setBusy(true);onBusy(true);setError("");try{const r=await fetch(endpoint,{method:"POST",body:form});if(!r.headers.get("content-type")?.includes("application/json"))throw Error("The media service is temporarily unavailable. Please try again.");const result=await r.json();if(!r.ok)throw Error(result.error||"Logo request failed.");await refresh();}catch(e){setError(e instanceof Error?e.message:"Please try again.");}finally{running.current=false;setBusy(false);onBusy(false);}}
 return <div className="order-logo">
 {!loaded&&!error&&<p className="setup-media-status" role="status">Loading your logo…</p>}
 {!loaded&&error&&<button type="button" className="setup-outline" disabled={busy} onClick={()=>{setError("");refresh().catch(e=>setError(e.message));}}>Reload logo</button>}
 {logo?<div className="logo-preview-card"><div className="logo-preview"><SetupImage key={logo.id} src={endpoint+"&image="+encodeURIComponent(logo.id)} alt="Your uploaded school logo"/></div><div><strong>{logo.filename}</strong><p>{logo.aiPermission?"AI-assisted preparation permitted":"Standard preparation only"}</p>{logo.imported?<p>Already received by Yotion. Contact us to replace it.</p>:<button type="button" className="setup-outline" disabled={busy} onClick={()=>{const f=new FormData();f.set("action","remove");f.set("id",logo.id);void perform(f);}}>Remove logo</button>}</div></div>:<>
 <p className="logo-help">Optional. A PNG with a transparent background is ideal. If you do not have a logo, we can use your school name.</p>
 <fieldset className="photo-permissions"><legend>Logo permissions</legend><label><input type="checkbox" checked={permission} onChange={e=>setPermission(e.target.checked)}/>I have permission to use this logo on my website.</label><label><input type="checkbox" checked={ai} onChange={e=>setAi(e.target.checked)}/>I allow AI-assisted preparation of my logo, such as improving resolution or removing a background (optional).</label></fieldset>
 <label className="photo-add logo-upload"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6"/></svg><strong>Choose your logo</strong><small>PNG, JPEG or WebP · up to 4 MiB</small><input aria-label="Choose your logo" type="file" accept="image/png,image/jpeg,image/webp" disabled={!loaded||busy||!permission} onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;if(file.size>4*1024*1024){setError("Choose a logo under 4 MiB.");return;}const f=new FormData();f.set("file",file);f.set("category","logo");f.set("permission","yes");f.set("aiPermission",ai?"yes":"no");void perform(f);}}/></label>
 {!permission&&<small>Confirm website usage permission to enable uploads.</small>}</>}
 {busy&&<p className="setup-media-status" role="status">Saving logo changes… Please wait.</p>}{error&&<p role="alert">{error}</p>}
 </div>;
}
