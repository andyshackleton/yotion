"use client";
import {useState,useRef} from "react";
import {SetupField} from "./SetupField";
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
 const [checkedSteps,setCheckedSteps]=useState<string[]>([]);
 const [attempted,setAttempted]=useState(false);
 const [photoBusy,setPhotoBusy]=useState(false);
 const [logoBusy,setLogoBusy]=useState(false);
 const [saving,setSaving]=useState(false);
 const [serverError,setServerError]=useState("");
 const [saveStatus,setSaveStatus]=useState("");
 const submitPending=useRef(false);
 const [values,setValues]=useState<Record<string,string>>(()=>Object.fromEntries(Object.entries(details).filter((entry):entry is [string,string]=>typeof entry[1]==="string")));
 const choices=(key:string,options:string[])=> <fieldset className="setup-choices"><legend>{key==="school_characteristics"?"Learners and lessons":key==="teaching_style"?"How would you describe your teaching style?":"Additional ways learners can contact you (optional)"}</legend>{options.map(option=>{const selected=(values[key]??"").split("|").filter(Boolean);return <label key={option}><input type="checkbox" checked={selected.includes(option)} onChange={e=>change(key,(e.target.checked?[...selected,option]:selected.filter(v=>v!==option)).join("|"))}/>{option}</label>})}<input type="hidden" name={key} value={key==="contact_methods"?["Enquiry form",...(values[key]??"").split("|").filter(v=>v&&v!=="Enquiry form")].join("|"):values[key]??""}/></fieldset>;
 const change=(key:string,value:string)=>setValues(v=>({...v,[key]:value}));
 const patch=(p:Partial<CustomerFacts>)=>setFacts(f=>({...f,...p}));
 const startWorkingHours=()=>patch({workingHours:workingDays.map(day=>({
  day,isWorkingDay:day==="monday",startTime:day==="monday"?"09:00":null,endTime:day==="monday"?"17:00":null,
 }))});
 const lookupRevision=useRef(0);
 const [lookupMessage,setLookupMessage]=useState("");
 const lookupLocality=async()=>{const postcode=facts.businessPostcode?.trim();if(!postcode||facts.location.trim())return;const revision=++lookupRevision.current;setLookupMessage("Looking up your postcode…");try{const response=await fetch("/api/postcode-locality?postcode="+encodeURIComponent(postcode));const data=await response.json();if(revision!==lookupRevision.current)return;if(response.ok&&typeof data.locality==="string"){setFacts(f=>f.location.trim()?f:{...f,location:data.locality});setLookupMessage("Suggested from your postcode. Please check and amend if needed.");}else setLookupMessage(data.message||"Enter your town or city manually.");}catch{if(revision===lookupRevision.current)setLookupMessage("Lookup unavailable. Enter your town or city manually.");}};
 const validate=()=>{const result:{step:string;message:string;field?:string}[]=[];const add=(step:string,message:string,field?:string)=>result.push({step,message,field});
 if(!facts.location.trim()||facts.location.length>140)add("school","Enter your business town or city.","location");
 for(const section of originalSections)for(const field of section.fields){const value=(values[field.key]??"").trim();if(field.required&&field.key!=="lessons"&&!value)add(section.id,field.key==="school"?"Enter your driving school name.":"Enter your teaching areas and pickup locations.",field.key);else if(value.length>field.max)add(section.id,field.label+" must be "+field.max+" characters or fewer.",field.key);}
 const checkHours=(value:unknown):boolean=>isWeeklyWorkingHours(value);
 if(facts.workingHours!==null&&!checkHours(facts.workingHours)){for(const d of facts.workingHours){if(d.isWorkingDay){const start=timeMinutes(d.startTime),end=timeMinutes(d.endTime);if(start===null||end===null||end<=start)add("teaching",d.day.charAt(0).toUpperCase()+d.day.slice(1)+": enter a valid start and end time, with the end after the start.");}}if(!result.some(x=>x.step==="teaching"&&x.message.includes("start and end")))add("teaching","Check the working hours for all seven days.");}
 for(const {message,field} of orderLessonIssues(values))add("teaching",message,field);
 const methods=(values.contact_methods??"").split("|");
 if(methods.includes("Phone")&&!values.public_phone?.trim())add("contact","Enter the phone number learners can call.","public_phone");
 if(methods.includes("WhatsApp")&&!values.whatsapp_number?.trim())add("contact","Enter your WhatsApp number.","whatsapp_number");
 if(!values.public_email?.trim())add("contact","Enter the email address that should receive website enquiries.","public_email");
 else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.public_email.trim()))add("contact","Enter an email address in the format name@example.com.","public_email");
 if(!["owned","register","help"].includes(values.domain_status??""))add("branding","Choose how you’ll arrange your domain name.","domain_status");else if(values.domain_status==="owned"&&!values.domain?.trim())add("branding","Enter the domain name you already own.","domain");
 if(facts.brandColour!==null&&!isBrandColour(facts.brandColour))add("branding","Choose a valid brand colour.");
 facts.learnerReviews.forEach((review,index)=>{if(!review.reviewerName.trim())add("extras","Review "+(index+1)+": enter the reviewer’s name.");if(!review.text.trim())add("extras","Review "+(index+1)+": enter the original review.");if(!isLearnerReviews([{...review,reviewerName:"Reviewer",text:"Review"}]))add("extras","Review "+(index+1)+": choose a valid pass month and year.");});
 if(facts.learnerReviews.length>0&&!facts.reviewsPermission)add("extras","Confirm you have permission to feature the learner reviews.");
 if(!isLearnerReviews(facts.learnerReviews)&&!result.some(x=>x.step==="extras"))add("extras","Check your review details and length.");
 return result;};
 const goToStep=(id:string,field?:string)=>{
  const index=briefSections.findIndex(s=>s.id===id);
  if(index<0)return;
  setStep(index);
  requestAnimationFrame(()=>{
   const target=field?document.getElementById("setup-"+field):null;
   (target??document.getElementById("setup-stage-"+id))?.focus();
  });
 };
 const currentIssues=validate().filter(issue=>attempted||checkedSteps.includes(issue.step));
 const fieldError=(field:string)=>currentIssues.find(issue=>issue.field===field)?.message;
 const activeIssues=currentIssues.filter(issue=>issue.step===briefSections[step].id);
 const placeholders:Record<string,string>={lessons:"e.g. Refresher lessons available",areas:"e.g. Aintree, Maghull and nearby areas",notes:"e.g. Please mention that I welcome nervous beginners.",other_socials:"e.g. Link to your Google Business Profile or TikTok",reviews:"Paste any previously supplied review notes here."};
 const topic=(title:string,description:string,children:React.ReactNode)=>
  <section className="setup-topic">
   <div className="setup-topic-heading"><h3>{title}</h3>{description&&<p>{description}</p>}</div>
   {children}
  </section>;
 const fields=(section:typeof briefSections[number],keys:string[])=><div className="setup-topic-fields">
  {section.fields.filter(field=>keys.includes(field.key)).map(field=>{
   const {key,label,max,type,multiline,help}=field;
   const value=values[key]??"";
   if(["instructor_photo","availability","reviews"].includes(key))return <input key={key} type="hidden" name={key} value={value}/>;
   const phone=key==="public_phone";
   const email=key==="public_email";
   const lessons=key==="lessons";
   const hidden=(phone&&!(values.contact_methods??"").split("|").includes("Phone"))||(key==="domain"&&values.domain_status!=="owned");
   const required=email||phone||key==="domain"||Boolean(field.required&&!lessons);
   const hint=email?"Website enquiry form messages are sent to this address.":lessons?"Add packages, refresher lessons or other options you’d like to mention.":help;
   const props={name:key,maxLength:max,value,placeholder:placeholders[key],onChange:(event:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>change(key,event.target.value)};
   return <SetupField key={key} id={"setup-"+key} label={email?"Email address for website enquiries":lessons?"Extra lesson details":key==="domain"?"Domain name":label}
    required={required} hint={hint} error={fieldError(key)} hidden={hidden}>
    {attributes=>multiline?<textarea {...props} {...attributes}/>:<input {...props} {...attributes} type={type??"text"}/>}
   </SetupField>;
  })}
 </div>;
 return <><link rel="stylesheet" href="/yotion-customer-form.css" precedence="yotion-form"/><div className="setup-progress"><div><strong>Step {step+1} of {briefSections.length}</strong></div><progress aria-label="Current setup step" value={step+1} max={briefSections.length}/></div><div className="setup-step-jump">
  <label htmlFor="setup-jump">Go to a step</label>
  <select id="setup-jump" value={briefSections[step].id} disabled={saving||photoBusy||logoBusy}
   onChange={event=>goToStep(event.target.value)}>
   {briefSections.map((section,index)=><option key={section.id} value={section.id}>{index+1}. {section.title}</option>)}
  </select>
 </div><div className="brief-layout"><nav aria-label="Setup steps"><p className="setup-nav-title">Your setup</p>{briefSections.map((s,i)=><button type="button" key={s.id} aria-current={step===i?"step":undefined} disabled={saving||photoBusy||logoBusy} onClick={()=>goToStep(s.id)}><span className="setup-step-number">{i+1}</span><span>{s.title}</span>{currentIssues.some(x=>x.step===s.id)&&<span className="setup-error-marker" aria-label="Needs attention">!</span>}</button>)}<p className="setup-nav-note">Use your private link to return to your saved progress.</p></nav>
 <form className="yotion-customer-form" method="post" action={"/order/setup?key="+encodeURIComponent(token)} noValidate onSubmit={async e=>{
   e.preventDefault();
   if(photoBusy||logoBusy||submitPending.current)return;
   const form=e.currentTarget;
   const action=(e.nativeEvent as SubmitEvent).submitter?.getAttribute("value")??"continue";
   if(!["continue","save","submit"].includes(action))return;
   const nextStep=action==="continue"?Math.min(step+1,briefSections.length-1):step;
   setServerError("");setSaveStatus("");
   if(action==="continue"||action==="submit"){
    const activeStep=briefSections[step].id;
    const found=validate().filter(issue=>action==="submit"||issue.step===activeStep);
    if(action==="submit")setAttempted(true);
    else setCheckedSteps(steps=>steps.includes(activeStep)?steps:[...steps,activeStep]);
    if(found.length){
     const summaryId=action==="submit"?"setup-validation-summary":"setup-step-errors";
     requestAnimationFrame(()=>document.getElementById(summaryId)?.focus());
     return;
    }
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
    if(nextStep!==step)goToStep(briefSections[nextStep].id);
   }catch(error){
    setServerError(error instanceof Error&&error.message!=="Failed to fetch"?error.message:"We couldn’t connect to Yotion. Your answers are still here. Please try again.");
   }finally{submitPending.current=false;setSaving(false);}
 }}>
 <input type="hidden" name="photo_permission" value={values.photo_permission??"no"}/><input type="hidden" name="photo_ai_permission" value={values.photo_ai_permission??"no"}/><input type="hidden" name="customerFacts" value={JSON.stringify(facts)}/><input type="hidden" name="step" value={briefSections[step].id}/>
 {briefSections.map((s,i)=><section className="setup-stage" id={"setup-stage-"+s.id} tabIndex={-1} key={s.id} inert={saving} hidden={step!==i}><div className="setup-stage-heading"><h2>{s.title}</h2><p>{s.id==="school"?"Start with the name and town or city learners will see on your website.":s.intro}</p></div>
 {step===i&&activeIssues.length>0&&<div className="setup-validation" id="setup-step-errors" tabIndex={-1} role="alert">
  <h3>Check this step</h3><ul>{activeIssues.map((issue,j)=><li key={j}>{issue.field?<button type="button" onClick={()=>goToStep(s.id,issue.field)}>{issue.message}</button>:issue.message}</li>)}</ul>
 </div>}
 {s.id==="school"&&<>
 <div className="setup-topic-fields setup-school-basics">
  <SetupField id="setup-school" label="Driving school name" required error={fieldError("school")}>{attributes=>
   <input {...attributes} name="school" maxLength={140} value={values.school??""} onChange={e=>change("school",e.target.value)}/>
  }</SetupField>
  <fieldset className="setup-location-group" aria-describedby="setup-location-help">
   <legend>Where your school is based</legend>
   <p id="setup-location-help" className="setup-field-hint">Enter your town or city, or use your postcode to find it. Your postcode stays private.</p>
   <div className="setup-location-fields">
    <SetupField id="setup-postcode" label="Postcode">{attributes=>
     <input {...attributes} value={facts.businessPostcode??""} maxLength={8} autoComplete="postal-code" placeholder="e.g. L9 6ER" onChange={e=>{lookupRevision.current++;setLookupMessage("");patch({businessPostcode:e.target.value});}} onBlur={lookupLocality}/>
    }</SetupField>
    <SetupField id="setup-location" label="Town or city" required error={fieldError("location")}>{attributes=>
     <input {...attributes} aria-describedby={[attributes["aria-describedby"],lookupMessage?"setup-location-status":null].filter(Boolean).join(" ")||undefined} value={facts.location} maxLength={140} placeholder="e.g. Liverpool" onChange={e=>{lookupRevision.current++;setLookupMessage("");patch({location:e.target.value});}}/>
    }</SetupField>
   </div>
   <p id="setup-location-status" className="setup-location-status" role="status">{lookupMessage}</p>
  </fieldset>
 </div>
 <section className="setup-optional-panel setup-description-panel" aria-labelledby="setup-school-description-heading">
  <h3 id="setup-school-description-heading">Tell us about your lessons <span className="setup-field-status">(optional)</span></h3>
  <p>Select all that apply. We’ll use your choices to write the introduction for your website.</p>
  {choices("school_characteristics",["Beginners","Nervous learners","Refresher lessons","Intensive lessons","Motorway lessons","Test preparation"])}
  <div className="setup-topic-fields"><SetupField id="setup-school_intro" label="Anything you’d like us to mention?">{attributes=>
   <textarea {...attributes} name="school_intro" maxLength={1500} value={values.school_intro??""} placeholder="For example, I teach at your pace and can collect you from home or work." onChange={e=>change("school_intro",e.target.value)}/>
  }</SetupField></div>
 </section>
 </>}
 {s.id==="instructor"&&<>
 {topic("Instructor details","Introduce the person learners will meet.",<>{fields(s,["instructor_name","instructor_photo"])}<div className="setup-topic-fields"><SetupField id="setup-instructor_experience" label="Instructor experience">{attributes=><select {...attributes} name="instructor_experience" value={values.instructor_experience??""} onChange={e=>change("instructor_experience",e.target.value)}><option value="">Select experience</option>{["Recently qualified","1–5 years","5–10 years","More than 10 years"].map(v=><option key={v}>{v}</option>)}</select>}</SetupField></div></>)}
 <section className="setup-optional-panel setup-description-panel" aria-labelledby="setup-teaching-approach-heading">
  <h3 id="setup-teaching-approach-heading">Your teaching approach <span className="setup-field-status">(optional)</span></h3>
  <p>Select all that apply. We’ll use your choices to introduce you to learners.</p>
  {choices("teaching_style",["Patient","Friendly","Calm","Encouraging","Structured","Flexible"])}
  <div className="setup-topic-fields"><SetupField id="setup-instructor_intro" label="Anything you’d like learners to know?">{attributes=>
   <textarea {...attributes} name="instructor_intro" maxLength={1500} value={values.instructor_intro??""}
    placeholder="For example, I break new skills into small steps and make time to practise the parts you find tricky."
    onChange={e=>change("instructor_intro",e.target.value)}/>
  }</SetupField></div>
 </section></>}
 {s.id==="photographs"&&<div className="setup-topic"><OrderPhotographs token={token} onBusy={setPhotoBusy} permission={values.photo_permission==="yes"} ai={values.photo_ai_permission==="yes"} onPermission={allowed=>change("photo_permission",allowed?"yes":"no")} onAi={allowed=>change("photo_ai_permission",allowed?"yes":"no")}/></div>}
 {s.id==="teaching"&&<>
 {topic("Lesson types and prices","Choose what you teach, then enter the hourly price for each lesson type.",<><div className="setup-topic-fields">
  <fieldset className="setup-transmission" aria-describedby={fieldError("transmission")?"setup-transmission-error":undefined}>
   <legend>Transmission <span className="setup-field-status"> (required)</span></legend>
   {fieldError("transmission")&&<p id="setup-transmission-error" className="setup-field-error">{fieldError("transmission")}</p>}
   <div className="setup-radio-options">{["Manual","Automatic","Both"].map((mode,i)=><label key={mode}>
    <input id={i===0?"setup-transmission":undefined} type="radio" name="transmission" value={mode}
     checked={values.transmission===mode} aria-required={true} aria-invalid={fieldError("transmission")?true:undefined}
     onChange={()=>change("transmission",mode)}/>{mode}
   </label>)}</div>
  </fieldset>
  <div className="setup-price-fields">
   {["Manual","Automatic"].map(mode=>{
    if(values.transmission!==mode&&values.transmission!=="Both")return null;
    const name=mode.toLowerCase()+"_hourly_price";
    return <SetupField key={mode} id={"setup-"+name} label={mode+" hourly price (£)"} required error={fieldError(name)}>
     {attributes=><input {...attributes} name={name} type="number" inputMode="decimal" min="0.01" max="999" step="0.01"
      value={values[name]??""} onChange={e=>change(name,e.target.value)} placeholder="e.g. 38.00"/>}
    </SetupField>;
   })}
  </div>
 </div>{fields(s,["lessons"])}</>)}
 {topic("Teaching areas","Help learners understand where you offer pickup and lessons.",fields(s,["areas"]))}
 {topic("Your working hours","Optional. Start with Monday, then copy it to the other weekdays if your hours are the same.",<>{(!facts.workingHours||!facts.workingHours.some(day=>day.isWorkingDay))&&<button className="setup-outline" type="button" onClick={startWorkingHours}>Start with Monday, 09:00–17:00</button>}{facts.workingHours&&<WeeklyWorkingHoursPicker value={facts.workingHours} onChange={workingHours=>patch({workingHours})}/>}{fields(s,["availability"])}{values.availability&&<p>Previously supplied hours: {values.availability}</p>}</>)}</>}
 {s.id==="contact"&&<>
 {topic("Website enquiries","",fields(s,["public_email"]))}
 {topic("Other contact methods","Choose any other ways learners can contact you.",<>
  {choices("contact_methods",["Phone","WhatsApp"])}
  <input type="hidden" name="contact_preference" value={values.contact_preference??""}/>
  <div className="setup-related-fields">
   {fields(s,["public_phone"])}
   {(values.contact_methods??"").split("|").includes("WhatsApp")&&<div className="setup-topic-fields">
    <SetupField id="setup-whatsapp_number" label="WhatsApp number" required error={fieldError("whatsapp_number")}>{attributes=>
     <input {...attributes} name="whatsapp_number" type="tel" maxLength={50} value={values.whatsapp_number??""} onChange={e=>change("whatsapp_number",e.target.value)}/>
    }</SetupField>
   </div>}
  </div>
 </>)}
 {topic("Social profiles","Optional links to your existing online profiles.",fields(s,["facebook","instagram","other_socials"]))}</>}
 {s.id==="branding"&&<>
 {topic("Brand colour","Choose the look of your online presence.",<BrandColourPicker value={facts.brandColour} onChange={brandColour=>patch({brandColour})}/>)}
 {topic("Your school logo","Already have a logo? Upload it and we’ll prepare it for your website.",<><OrderLogo token={token} onBusy={setLogoBusy}/><input type="hidden" name="branding" value={values.branding??""}/>{values.branding&&<p className="logo-help">Previously supplied branding: {values.branding}</p>}</>)}
 {topic("Your domain name","Choose how you would like to arrange your website address.",<><fieldset className="setup-domain"><legend>Your domain <span className="setup-field-status"> (required)</span></legend>{fieldError("domain_status")&&<p className="setup-field-error" id="setup-domain_status-error">{fieldError("domain_status")}</p>}{[["owned","I already own a domain"],["register","I still need to register one"],["help","I’d like help choosing one"]].map(([v,l])=><label className="setup-domain-option" key={v}><input type="radio" name="domain_status" id={v==="owned"?"setup-domain_status":undefined} aria-describedby={fieldError("domain_status")?"setup-domain_status-error":undefined} aria-required={true} value={v} checked={values.domain_status===v} onChange={()=>change("domain_status",v)}/>{l}</label>)}</fieldset>{fields(s,["domain"])}</>)}</>}
 {s.id==="extras"&&<>
 {topic("Learner reviews","Help new learners hear from people you have taught.",<><LearnerReviewEditor value={facts.learnerReviews} permission={facts.reviewsPermission} onChange={learnerReviews=>patch({learnerReviews})} onPermissionChange={reviewsPermission=>patch({reviewsPermission})}/>{fields(s,["reviews"])}{values.reviews&&<p>Previously supplied review notes: {values.reviews}</p>}</>)}
 {topic("Anything else?","Optional requests or questions for the Yotion team.",fields(s,["notes"]))}
 <div className="setup-next-note"><h3>What happens next?</h3><p>We’ll review your information, prepare your website and contact you when it is ready for approval.</p></div></>}

 </section>)}
 {attempted&&currentIssues.length>0&&<div className="setup-validation" id="setup-validation-summary" tabIndex={-1} role="alert"><h3>Some details need your attention</h3><p>Select a step below to correct its details. Your answers are still here.</p>{briefSections.filter(s=>currentIssues.some(x=>x.step===s.id)).map(s=><div key={s.id}><button type="button" onClick={()=>goToStep(s.id)}>Step {briefSections.indexOf(s)+1} — {s.title} →</button><ul>{currentIssues.filter(x=>x.step===s.id).map((x,j)=><li key={j}>{x.field?<button type="button" onClick={()=>goToStep(s.id,x.field)}>{x.message}</button>:x.message}</li>)}</ul></div>)}</div>}{serverError&&<div className="setup-validation" role="alert">{serverError}</div>}<p className="setup-save-status" role="status">{saving?"Saving your details…":saveStatus}</p><div className="setup-action-area">{step<briefSections.length-1&&<p className="setup-next-step">Next: {briefSections[step+1].title}</p>}<div className="setup-actions">{step>0&&<button type="button" disabled={photoBusy||logoBusy||saving} onClick={()=>goToStep(briefSections[step-1].id)}>Back</button>}{step<briefSections.length-1?<>{activeIssues.length>0&&<button className="setup-save" disabled={photoBusy||logoBusy||saving} name="action" value="save">Save draft</button>}<button className="setup-primary yotion-form-action" disabled={photoBusy||logoBusy||saving} name="action" value="continue">{saving?"Saving…":"Save and continue"}</button></>:<><button className="setup-save" disabled={photoBusy||logoBusy||saving} name="action" value="save">Save draft</button><button className="setup-primary yotion-form-action" disabled={photoBusy||logoBusy||saving} name="action" value="submit">Submit my website details</button></>}</div></div>
 </form></div></>;
}
