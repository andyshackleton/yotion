"use client";
import {useState,useRef} from "react";
import {OrderPhotographs} from "./OrderPhotographs";
import {orderLessonIssues} from "../../../../lib/yotion-order-lesson-validation";
import {OrderLogo} from "./OrderLogo";
import {WeeklyWorkingHoursPicker} from "../../../../components/WeeklyWorkingHoursPicker";
import {LearnerReviewEditor} from "../../../../components/LearnerReviewEditor";
import {BrandColourPicker} from "../../../../components/BrandColourPicker";
import {workingDays,isWeeklyWorkingHours,isLearnerReviews,isBrandColour,timeMinutes,type CustomerFacts} from "../../../../lib/yotion-customer-facts";
import {briefSections as originalSections} from "../../../../lib/yotion-website-brief";
const briefSections=[...originalSections.slice(0,2),{id:"photographs",title:"Your photographs",intro:"Help us personalise your website with photographs of you and your instructor car.",fields:[]},...originalSections.slice(2)];
type Props={token:string;details:Record<string,unknown>;initialStep?:string};
export function SetupForm({token,details,initialStep}:Props){
 const saved=details.customerFacts as CustomerFacts|undefined;
 const [facts,setFacts]=useState<CustomerFacts>(saved??{location:typeof details.location==="string"?details.location:"",workingHours:null,learnerReviews:[],reviewsPermission:false,brandColour:null});
 const [step,setStep]=useState(Math.max(0,briefSections.findIndex(s=>s.id===initialStep)));
 const [issues,setIssues]=useState<{step:string;message:string}[]>([]);
 const [attempted,setAttempted]=useState(false);
 const [photoBusy,setPhotoBusy]=useState(false);
 const [logoBusy,setLogoBusy]=useState(false);
 const [saving,setSaving]=useState(false);
 const [serverError,setServerError]=useState("");
 const [saveStatus,setSaveStatus]=useState("");
 const submitPending=useRef(false);
 const [values,setValues]=useState<Record<string,string>>(()=>Object.fromEntries(Object.entries(details).filter((entry):entry is [string,string]=>typeof entry[1]==="string")));
 const choices=(key:string,options:string[])=> <fieldset className="setup-choices"><legend>{key==="school_characteristics"?"Who do you help?":key==="teaching_style"?"How would you describe your teaching style?":"Additional ways learners can contact you (optional)"}</legend>{options.map(option=>{const selected=(values[key]??"").split("|").filter(Boolean);return <label key={option}><input type="checkbox" checked={selected.includes(option)} onChange={e=>change(key,(e.target.checked?[...selected,option]:selected.filter(v=>v!==option)).join("|"))}/>{option}</label>})}<input type="hidden" name={key} value={key==="contact_methods"?["Enquiry form",...(values[key]??"").split("|").filter(v=>v&&v!=="Enquiry form")].join("|"):values[key]??""}/></fieldset>;
 const change=(key:string,value:string)=>setValues(v=>({...v,[key]:value}));
 const patch=(p:Partial<CustomerFacts>)=>setFacts(f=>({...f,...p}));
 const startWorkingHours=()=>patch({workingHours:workingDays.map(day=>({
  day,isWorkingDay:day==="monday",startTime:day==="monday"?"09:00":null,endTime:day==="monday"?"17:00":null,
 }))});
 const lookupRevision=useRef(0);
 const [lookupMessage,setLookupMessage]=useState("");
 const lookupLocality=async()=>{const postcode=facts.businessPostcode?.trim();if(!postcode||facts.location.trim())return;const revision=++lookupRevision.current;setLookupMessage("Looking up your postcode…");try{const response=await fetch("/api/postcode-locality?postcode="+encodeURIComponent(postcode));const data=await response.json();if(revision!==lookupRevision.current)return;if(response.ok&&typeof data.locality==="string"){setFacts(f=>f.location.trim()?f:{...f,location:data.locality});setLookupMessage("Suggested from your postcode. Please check and amend if needed.");}else setLookupMessage(data.message||"Enter your town or city manually.");}catch{if(revision===lookupRevision.current)setLookupMessage("Lookup unavailable. Enter your town or city manually.");}};
 const validate=()=>{const result:{step:string;message:string}[]=[];const add=(step:string,message:string)=>result.push({step,message});
 if(!facts.location.trim()||facts.location.length>140)add("school","Enter your business town or city.");
 for(const section of originalSections)for(const field of section.fields){const value=(values[field.key]??"").trim();if(field.required&&field.key!=="lessons"&&!value)add(section.id,"Complete "+field.label.toLowerCase()+".");else if(value.length>field.max)add(section.id,field.label+" is too long.");}
 const checkHours=(value:unknown):boolean=>isWeeklyWorkingHours(value);
 if(facts.workingHours!==null&&!checkHours(facts.workingHours)){for(const d of facts.workingHours){if(d.isWorkingDay){const start=timeMinutes(d.startTime),end=timeMinutes(d.endTime);if(start===null||end===null||end<=start)add("teaching",d.day.charAt(0).toUpperCase()+d.day.slice(1)+": enter a valid start and end time, with the end after the start.");}}if(!result.some(x=>x.step==="teaching"&&x.message.includes("start and end")))add("teaching","Check the working hours for all seven days.");}
 for(const message of orderLessonIssues(values))add("teaching",message);
 const methods=(values.contact_methods??"").split("|");
 if(methods.includes("Phone")&&!values.public_phone?.trim())add("contact","Enter the phone number learners can call.");
 if(methods.includes("WhatsApp")&&!values.whatsapp_number?.trim())add("contact","Enter your WhatsApp number.");
 if(!values.public_email?.trim())add("contact","Enter the email address that should receive website enquiries.");
 else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.public_email.trim()))add("contact","Enter a valid enquiry email address.");
 if(!["owned","register","help"].includes(values.domain_status??""))add("branding","Choose one of the Your domain options.");else if(values.domain_status==="owned"&&!values.domain?.trim())add("branding","Enter the domain name you already own.");
 if(facts.brandColour!==null&&!isBrandColour(facts.brandColour))add("branding","Choose a valid brand colour.");
 facts.learnerReviews.forEach((review,index)=>{if(!review.reviewerName.trim())add("extras","Review "+(index+1)+": enter the reviewer’s name.");if(!review.text.trim())add("extras","Review "+(index+1)+": enter the original review.");if(!isLearnerReviews([{...review,reviewerName:"Reviewer",text:"Review"}]))add("extras","Review "+(index+1)+": choose a valid pass month and year.");});
 if(facts.learnerReviews.length>0&&!facts.reviewsPermission)add("extras","Confirm you have permission to feature the learner reviews.");
 if(!isLearnerReviews(facts.learnerReviews)&&!result.some(x=>x.step==="extras"))add("extras","Check your review details and length.");
 return result;};
 const goToIssue=(id:string)=>{const index=briefSections.findIndex(s=>s.id===id);if(index>=0){setStep(index);requestAnimationFrame(()=>document.getElementById("setup-stage-"+id)?.focus());}};
 const currentIssues=attempted?validate():issues;
 const placeholders:Record<string,string>={school_intro:"e.g. Friendly automatic lessons for beginners and nervous learners.",instructor_intro:"e.g. Recently qualified, patient and calm. I enjoy helping learners build confidence.",lessons:"e.g. Automatic lessons £35 per hour; refresher lessons available.",areas:"e.g. Aintree, Maghull and nearby areas",notes:"e.g. Please mention that I welcome nervous beginners.",other_socials:"e.g. Link to your Google Business Profile or TikTok",reviews:"Paste any previously supplied review notes here."};
 const topic=(title:string,description:string,icon:string,children:React.ReactNode)=><div className="setup-topic"><div className="setup-topic-heading"><span className="setup-topic-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon}/></svg></span><div><h3>{title}</h3><p>{description}</p></div></div>{children}</div>;
 const fields=(s:typeof briefSections[number],keys:string[])=><div className="setup-topic-fields">{s.fields.filter(f=>keys.includes(f.key)).map(f=>{if(f.key==="instructor_photo")return <input key={f.key} type="hidden" name={f.key} value={values[f.key]??""}/>;if(["availability","reviews"].includes(f.key))return <input key={f.key} type="hidden" name={f.key} value={values[f.key]??""}/>;const methods=(values.contact_methods??"").split("|");const hide=f.key==="public_phone"&&!methods.includes("Phone");const required=f.key==="public_email"||(f.key==="public_phone"&&!hide)||(f.required&&f.key!=="lessons");const label=f.key==="public_email"?"Email address for website enquiries":f.key==="lessons"?"Extra lesson details (optional)":f.label;return <label key={f.key} hidden={hide}>{label}{required?" (required)":""}{f.key==="public_email"?<small>We send enquiry form messages here. This address is used for delivery.</small>:f.help&&f.key!=="lessons"&&<small>{f.help}</small>}{f.multiline?<textarea name={f.key} maxLength={f.max} value={values[f.key]??""} placeholder={placeholders[f.key]} onChange={e=>change(f.key,e.target.value)}/>:<input name={f.key} aria-required={required||undefined} type={f.type??"text"} maxLength={f.max} value={values[f.key]??""} placeholder={placeholders[f.key]} onChange={e=>change(f.key,e.target.value)}/>}</label>})}</div>;
 return <><div className="setup-progress"><div><strong>Step {step+1} of {briefSections.length}</strong><span>{briefSections[step].title}</span></div><progress aria-label="Current setup step" value={step+1} max={briefSections.length}/></div><div className="brief-layout"><nav aria-label="Setup steps"><p className="setup-nav-title">Your setup</p>{briefSections.map((s,i)=><button type="button" key={s.id} aria-current={step===i?"step":undefined} disabled={saving||photoBusy||logoBusy} onClick={()=>setStep(i)}><span className="setup-step-number">{i+1}</span><span>{s.title}</span>{currentIssues.some(x=>x.step===s.id)&&<span className="setup-error-marker" aria-label="Needs attention">!</span>}</button>)}<p className="setup-nav-note">Save and continue at each step. You can close the form and return using your private link.</p></nav>
 <form method="post" action={"/order/setup?key="+encodeURIComponent(token)} noValidate onSubmit={async e=>{
   e.preventDefault();
   if(photoBusy||logoBusy||submitPending.current)return;
   const form=e.currentTarget;
   const action=(e.nativeEvent as SubmitEvent).submitter?.getAttribute("value")??"continue";
   if(!["continue","save","submit"].includes(action))return;
   const nextStep=action==="continue"?Math.min(step+1,briefSections.length-1):step;
   setServerError("");setSaveStatus("");
   if(action==="submit"){
    const found=validate();setAttempted(true);setIssues(found);
    if(found.length){requestAnimationFrame(()=>document.getElementById("setup-validation-summary")?.focus());return;}
   }
   const body=new URLSearchParams();
   new FormData(form).forEach((v,k)=>{if(typeof v==="string")body.append(k,v)});
   body.set("action",action==="submit"?"submit":"save");
   body.set("step",briefSections[nextStep].id);
   submitPending.current=true;setSaving(true);
   try{
    const response=await fetch("/order/setup?key="+encodeURIComponent(token),{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","X-Yotion-Setup":"1"},body,redirect:"error"});
    if(!response.headers.get("content-type")?.includes("application/json"))throw Error("We couldn’t confirm your changes. Your answers are still here. Please try again.");
    const result=await response.json();
    if(!response.ok)throw Error(typeof result.message==="string"?result.message:"We couldn’t save your details. Please try again.");
    if(typeof result.url!=="string"||!result.url.startsWith("/order/setup?"))throw Error("We couldn’t confirm your changes. Please try again.");
    if(action==="submit"||result.submitted){window.location.assign(result.url);return;}
    const current=new URL(window.location.href);
    current.searchParams.set("step",briefSections[nextStep].id);
    current.searchParams.delete("saved");
    window.history.replaceState(null,"",current);
    setSaveStatus("Progress saved. You can return using your private link.");
    if(nextStep!==step)goToIssue(briefSections[nextStep].id);
   }catch(error){
    setServerError(error instanceof Error&&error.message!=="Failed to fetch"?error.message:"We couldn’t connect to Yotion. Your answers are still here. Please try again.");
   }finally{submitPending.current=false;setSaving(false);}
 }}>
 <input type="hidden" name="photo_permission" value={values.photo_permission??"no"}/><input type="hidden" name="photo_ai_permission" value={values.photo_ai_permission??"no"}/><input type="hidden" name="customerFacts" value={JSON.stringify(facts)}/><input type="hidden" name="step" value={briefSections[step].id}/>
 {briefSections.map((s,i)=><section className="setup-stage" id={"setup-stage-"+s.id} tabIndex={-1} key={s.id} inert={saving} hidden={step!==i}><div className="setup-stage-heading"><span className="setup-stage-kicker">STEP {i+1} OF {briefSections.length}</span><h2>{s.title}</h2><p>{s.intro}</p></div>
 {currentIssues.some(x=>x.step===s.id)&&<div className="setup-validation" role="alert"><strong>Please check this step</strong><ul>{currentIssues.filter(x=>x.step===s.id).map((x,j)=><li key={j}>{x.message}</li>)}</ul></div>}
 {s.id==="school"&&<>
 <div className="setup-topic"><div className="setup-topic-heading"><span className="setup-topic-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M9 10h.01M15 10h.01"/></svg></span><div><h3>School details</h3><p>The name and location learners will see on your website.</p></div></div><div className="setup-topic-fields"><label>Driving school name *<input name="school" maxLength={140} value={values.school??""} placeholder="e.g. Greenlane Driving" onChange={e=>change("school",e.target.value)}/></label><label>Business postcode (optional)<input value={facts.businessPostcode??""} maxLength={8} autoComplete="postal-code" placeholder="e.g. L9 6ER" onChange={e=>{lookupRevision.current++;setLookupMessage("");patch({businessPostcode:e.target.value});}} onBlur={lookupLocality}/><small>Used to suggest your locality, not displayed on your website.</small></label><label>Where are you based? *<input value={facts.location} maxLength={140} placeholder="e.g. Liverpool" onChange={e=>{lookupRevision.current++;setLookupMessage("");patch({location:e.target.value});}}/><small role="status">{lookupMessage||"Your business town or city, not your home address."}</small></label></div></div>
 <div className="setup-topic"><div className="setup-topic-heading"><span className="setup-topic-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5v2"/></svg></span><div><h3>Your learners</h3><p>Select the types of learners and lessons you support.</p></div></div>{choices("school_characteristics",["Beginners","Nervous learners","Refresher lessons","Intensive lessons","Motorway lessons","Test preparation"])}</div>
 <div className="setup-topic"><div className="setup-topic-heading"><span className="setup-topic-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 4h16v13H9l-5 4V4ZM8 8h8m-8 4h6"/></svg></span><div><h3>What makes your school different?</h3><p>Tell us in your own words. A few rough notes are fine.</p></div></div><div className="setup-topic-fields"><label>About your school <small>Optional</small><textarea name="school_intro" maxLength={1500} value={values.school_intro??""} placeholder={placeholders.school_intro} onChange={e=>change("school_intro",e.target.value)}/></label></div><p className="setup-writing-note">You don’t need to write polished website copy. We’ll take care of that for you.</p></div>
 </>}
 {s.id==="instructor"&&<>
 {topic("Instructor details","Introduce the person learners will meet.","M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21v-2a8 8 0 0 1 16 0v2",<>{fields(s,["instructor_name","instructor_photo"])}<div className="setup-topic-fields"><label>Instructor experience<select name="instructor_experience" value={values.instructor_experience??""} onChange={e=>change("instructor_experience",e.target.value)}><option value="">Select experience (optional)</option>{["Recently qualified","1–5 years","5–10 years","More than 10 years"].map(v=><option key={v}>{v}</option>)}</select></label></div></>)}
 {topic("Your teaching approach","Choose the qualities that describe your lessons.","M4 5h16v12H9l-5 4V5Zm4 4h8m-8 4h6",<>{choices("teaching_style",["Patient","Friendly","Calm","Encouraging","Structured","Flexible"])}{fields(s,["instructor_intro"])}</>)}</>}
 {s.id==="photographs"&&topic("Personalise your website","Add your own photographs or return to this later.","M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M16 8h.01",<OrderPhotographs token={token} onBusy={setPhotoBusy} permission={values.photo_permission==="yes"} ai={values.photo_ai_permission==="yes"} onPermission={allowed=>change("photo_permission",allowed?"yes":"no")} onAi={allowed=>change("photo_ai_permission",allowed?"yes":"no")}/>)}
 {s.id==="teaching"&&<>
 {topic("Lesson types and prices","Tell us what you teach and what learners can expect to pay.","M3 16V9l2-4h14l2 4v7H3Zm0-6h18M6 13h2m8 0h2M5 16v3m14-3v3",<><div className="setup-topic-fields"><label>Transmission (required)<select aria-required="true" name="transmission" value={values.transmission??""} onChange={e=>change("transmission",e.target.value)}><option value="">Select transmission</option><option>Manual</option><option>Automatic</option><option>Both</option></select></label>{["Manual","Automatic"].map(v=><label key={v} hidden={values.transmission!==v&&values.transmission!=="Both"}>{v} hourly price (£) <small>Required for {v.toLowerCase()} lessons</small><input name={v.toLowerCase()+"_hourly_price"} type="number" min="0.01" max="999" step="0.01" disabled={values.transmission!==v&&values.transmission!=="Both"} value={values[v.toLowerCase()+"_hourly_price"]??""} onChange={e=>change(v.toLowerCase()+"_hourly_price",e.target.value)} placeholder="e.g. 35.00"/></label>)}</div>{fields(s,["lessons"])}</>)}
 {topic("Teaching areas","Help learners understand where you offer pickup and lessons.","M12 22s8-7 8-13a8 8 0 0 0-16 0c0 6 8 13 8 13Zm0-10a3 3 0 1 0 0-6 3 3 0 0 0 0 6",fields(s,["areas"]))}
 {topic("Your working hours","Optional. Start with Monday, then copy it to the other weekdays if your hours are the same.","M3 5h18v16H3zM7 2v6m10-6v6M3 10h18",<>{(!facts.workingHours||!facts.workingHours.some(day=>day.isWorkingDay))&&<button className="setup-outline" type="button" onClick={startWorkingHours}>Start with Monday, 09:00–17:00</button>}{facts.workingHours&&<WeeklyWorkingHoursPicker value={facts.workingHours} onChange={workingHours=>patch({workingHours})}/>}{fields(s,["availability"])}{values.availability&&<p>Previously supplied hours: {values.availability}</p>}</>)}</>}
 {s.id==="contact"&&<>
 {topic("Enquiry methods","Choose how learners should contact your school.","M4 4h16v13H9l-5 4V4Z",<><p>The website enquiry form is included. Select any additional ways you want learners to contact you.</p>{choices("contact_methods",["Phone","WhatsApp"])}<input type="hidden" name="contact_preference" value={values.contact_preference??""}/></>)}
 {topic("Contact details","Enter the address that receives website enquiries. Add a phone or WhatsApp number if you selected those options.","M3 5h18v14H3zM3 5l9 8 9-8",<>{fields(s,["public_phone","public_email"])}{(values.contact_methods??"").includes("WhatsApp")&&<div className="setup-topic-fields"><label>WhatsApp number (required)<input name="whatsapp_number" type="tel" maxLength={50} value={values.whatsapp_number??""} onChange={e=>change("whatsapp_number",e.target.value)}/></label></div>}</>)}
 {topic("Social profiles","Optional links to your existing online profiles.","M9 15l6-6M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m2 10a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-2 2",fields(s,["facebook","instagram","other_socials"]))}</>}
 {s.id==="branding"&&<>
 {topic("Brand colour","Choose the look of your online presence.","M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h5a3 3 0 0 0 3-3c0-4-4-7-9-7Z",<BrandColourPicker value={facts.brandColour} onChange={brandColour=>patch({brandColour})}/>)}
 {topic("Your school logo","Already have a logo? Upload it and we’ll prepare it for your website.","M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6",<><OrderLogo token={token} onBusy={setLogoBusy}/><input type="hidden" name="branding" value={values.branding??""}/>{values.branding&&<p className="logo-help">Previously supplied branding: {values.branding}</p>}</>)}
 {topic("Your domain name","Choose how you would like to arrange your website address.","M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c-5 5-5 13 0 18m0-18c5 5 5 13 0 18",<><fieldset className="setup-domain"><legend>Your domain *</legend>{[["owned","I already own a domain"],["register","I still need to register one"],["help","I’d like help choosing one"]].map(([v,l])=><label className="setup-domain-option" key={v}><input type="radio" name="domain_status" value={v} checked={values.domain_status===v} onChange={()=>change("domain_status",v)}/>{l}</label>)}</fieldset>{fields(s,["domain"])}</>)}</>}
 {s.id==="extras"&&<>
 {topic("Learner reviews","Help new learners hear from people you have taught.","M12 3l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",<><LearnerReviewEditor value={facts.learnerReviews} permission={facts.reviewsPermission} onChange={learnerReviews=>patch({learnerReviews})} onPermissionChange={reviewsPermission=>patch({reviewsPermission})}/>{fields(s,["reviews"])}{values.reviews&&<p>Previously supplied review notes: {values.reviews}</p>}</>)}
 {topic("Anything else?","Optional requests or questions for the Yotion team.","M4 4h16v13H9l-5 4V4Zm4 4h8m-8 4h6",fields(s,["notes"]))}
 <div className="setup-next-note"><h3>What happens next?</h3><p>We’ll review your information, prepare your website and contact you when it is ready for approval.</p></div></>}

 </section>)}
 {currentIssues.length>0&&<div className="setup-validation" id="setup-validation-summary" tabIndex={-1} role="alert"><h3>Some details need your attention</h3><p>Select a step below to correct its details. Your answers are still here.</p>{briefSections.filter(s=>currentIssues.some(x=>x.step===s.id)).map(s=><div key={s.id}><button type="button" onClick={()=>goToIssue(s.id)}>Step {briefSections.indexOf(s)+1} — {s.title} →</button><ul>{currentIssues.filter(x=>x.step===s.id).map((x,j)=><li key={j}>{x.message}</li>)}</ul></div>)}</div>}{serverError&&<div className="setup-validation" role="alert">{serverError}</div>}<p className="setup-save-status" role="status">{saving?"Saving your details…":saveStatus}</p><div className="setup-actions">{step>0&&<button type="button" disabled={photoBusy||logoBusy||saving} onClick={()=>goToIssue(briefSections[step-1].id)}>Back</button>}{step<briefSections.length-1?<button className="setup-primary" disabled={photoBusy||logoBusy||saving} name="action" value="continue">{saving?"Saving…":"Save and continue"}</button>:<><button className="setup-save" disabled={photoBusy||logoBusy||saving} name="action" value="save">Save draft</button><button className="setup-primary" disabled={photoBusy||logoBusy||saving} name="action" value="submit">Submit my website details</button></>}</div>
 </form></div></>;
}
