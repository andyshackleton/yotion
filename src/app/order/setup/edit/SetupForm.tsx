"use client";
import {useState} from "react";
import {WeeklyWorkingHoursPicker} from "../../../../components/WeeklyWorkingHoursPicker";
import {LearnerReviewEditor} from "../../../../components/LearnerReviewEditor";
import {BrandColourPicker} from "../../../../components/BrandColourPicker";
import {workingDays,validateCustomerFacts,type CustomerFacts} from "../../../../lib/yotion-customer-facts";
import {briefSections} from "../../../../lib/yotion-website-brief";
type Props={token:string;details:Record<string,unknown>;initialStep?:string};
export function SetupForm({token,details,initialStep}:Props){
 const saved=details.customerFacts as CustomerFacts|undefined;
 const [facts,setFacts]=useState<CustomerFacts>(saved??{location:typeof details.location==="string"?details.location:"",workingHours:null,learnerReviews:[],reviewsPermission:false,brandColour:null});
 const [step,setStep]=useState(Math.max(0,briefSections.findIndex(s=>s.id===initialStep)));
 const [error,setError]=useState("");
 const [values,setValues]=useState<Record<string,string>>(()=>Object.fromEntries(Object.entries(details).filter((entry):entry is [string,string]=>typeof entry[1]==="string")));
 const change=(key:string,value:string)=>setValues(v=>({...v,[key]:value}));
 const patch=(p:Partial<CustomerFacts>)=>setFacts(f=>({...f,...p}));
 const placeholders:Record<string,string>={school_intro:"e.g. Friendly automatic lessons for beginners and nervous learners.",instructor_intro:"e.g. Recently qualified, patient and calm. I enjoy helping learners build confidence.",lessons:"e.g. Automatic lessons £35 per hour; refresher lessons available.",areas:"e.g. Aintree, Maghull and nearby areas",notes:"e.g. Please mention that I welcome nervous beginners.",other_socials:"e.g. Link to your Google Business Profile or TikTok",reviews:"Paste any previously supplied review notes here."};
 return <div className="brief-layout"><nav aria-label="Setup steps">{briefSections.map((s,i)=><button type="button" key={s.id} aria-current={step===i?"step":undefined} onClick={()=>setStep(i)}>{s.title}</button>)}</nav>
 <form method="post" action={"/order/setup?key="+encodeURIComponent(token)} noValidate onSubmit={e=>{const action=(e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");if(action==="submit"&&!validateCustomerFacts(facts)){e.preventDefault();setError("Check your location, working hours, review details and permission before submitting.");}}}>
 <input type="hidden" name="customerFacts" value={JSON.stringify(facts)}/><input type="hidden" name="step" value={briefSections[step].id}/>
 {briefSections.map((s,i)=><section key={s.id} hidden={step!==i}><small>Step {i+1} of {briefSections.length}</small><h2>{s.title}</h2><p>{s.intro}</p>
 {s.id==="school"&&<label>Where are you based? *<input value={facts.location} maxLength={140} placeholder="Town or city, e.g. Liverpool" onChange={e=>patch({location:e.target.value})}/><small>Your business location, not your home address.</small></label>}
 {s.id==="branding"&&<><BrandColourPicker value={facts.brandColour} onChange={brandColour=>patch({brandColour})}/><fieldset><legend>Your domain *</legend>{[["owned","I already own a domain"],["register","I still need to register one"],["help","I’d like help choosing one"]].map(([v,l])=><label key={v}><input type="radio" name="domain_status" value={v} checked={values.domain_status===v} onChange={()=>change("domain_status",v)}/>{l}</label>)}</fieldset></>}
 {s.fields.map(f=>{if(["availability","reviews"].includes(f.key))return <input key={f.key} type="hidden" name={f.key} value={values[f.key]??""}/>;return <label key={f.key}>{f.label}{f.required?" *":""}{f.help&&<small>{f.help}</small>}{f.multiline?<textarea name={f.key} maxLength={f.max} value={values[f.key]??""} placeholder={placeholders[f.key]} onChange={e=>change(f.key,e.target.value)}/>:<input name={f.key} type={f.type??"text"} maxLength={f.max} value={values[f.key]??""} placeholder={placeholders[f.key]} onChange={e=>change(f.key,e.target.value)}/>}</label>})}
 {s.id==="teaching"&&<>{facts.workingHours?<WeeklyWorkingHoursPicker value={facts.workingHours} onChange={workingHours=>patch({workingHours})}/>:<button type="button" onClick={()=>patch({workingHours:workingDays.map(day=>({day,isWorkingDay:false,startTime:null,endTime:null}))})}>Set my working hours</button>}{values.availability&&<p>Previously supplied hours: {values.availability}</p>}</>}
 {s.id==="extras"&&<><LearnerReviewEditor value={facts.learnerReviews} permission={facts.reviewsPermission} onChange={learnerReviews=>patch({learnerReviews})} onPermissionChange={reviewsPermission=>patch({reviewsPermission})}/>{values.reviews&&<p>Previously supplied review notes: {values.reviews}</p>}</>}
 </section>)}
 {error&&<p role="alert">{error}</p>}<div className="setup-actions">{step>0&&<button type="button" onClick={()=>setStep(s=>s-1)}>Back</button>}<button name="action" value="save">Save and finish later</button>{step<briefSections.length-1?<button type="button" onClick={()=>setStep(s=>s+1)}>Continue</button>:<button name="action" value="submit">Submit my website details</button>}</div>
 </form></div>;
}
