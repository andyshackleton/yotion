import {briefSections} from "./yotion-website-brief";
import {validateCustomerFacts} from "./yotion-customer-facts";
import {drawerStyles} from "./yotion-admin-image-drawer";
const e=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
export function customerBriefDrawer(details:Record<string,unknown>|null){
 const used=new Set<string>();
 const row=(key:string,label:string,value:unknown)=>{used.add(key);return value==null||value===""?"":'<dt>'+e(label)+'</dt><dd>'+e(typeof value==="object"?JSON.stringify(value,null,2):value)+'</dd>';};
 const section=(title:string,rows:string)=>rows?'<section><h3>'+e(title)+'</h3><dl>'+rows+'</dl></section>':"";
 let body=details?briefSections.map(s=>section(s.title,s.fields.map(f=>row(f.key,f.label,details[f.key])).join(""))).join(""):"<p>No submitted customer brief is available for this website.</p>";
 if(details){
 const facts=details.customerFacts;
 if(validateCustomerFacts(facts)){
 used.add("customerFacts");
 body+=section("Structured customer preferences",row("location","Location",facts.location)+row("brandColour","Selected colour",facts.brandColour?facts.brandColour.name+(facts.brandColour.hex?" · "+facts.brandColour.hex:""):"Not supplied")+row("workingHours","Working hours",facts.workingHours?.map(d=>d.day+": "+(d.isWorkingDay?d.startTime+" – "+d.endTime:"Not working")).join("\n"))+row("reviewsPermission","Permission to publish reviews",facts.reviewsPermission?"Yes":"No")+facts.learnerReviews.map((r,i)=>row("review"+i,"Learner review "+(i+1),r.reviewerName+" · "+r.passedMonth+"/"+r.passedYear+"\n"+r.text)).join(""));
 }
 body+=section("Additional submitted answers",Object.entries(details).filter(([k])=>!used.has(k)&&k!=="setup_step").map(([k,v])=>row(k,k.replace(/_/g," "),v)).join(""));
 }
 return '<style>'+drawerStyles+'.brief-drawer{width:min(560px,100vw)}.brief-drawer section{border-top:1px solid #dce6dd;padding:12px 0}.brief-drawer dt{font-weight:650;font-size:13px;margin-top:12px}.brief-drawer dd{margin:4px 0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}</style><dialog class="asset-drawer brief-drawer" id="customer-brief" aria-labelledby="brief-title"><header><div><span>Original submission · Read only</span><h2 id="brief-title">Customer brief</h2></div><button type="button" id="brief-close" aria-label="Close customer brief">×</button></header><div class="asset-drawer-body">'+body+'</div></dialog><script>document.getElementById("brief-open")?.addEventListener("click",()=>document.getElementById("customer-brief").showModal());document.getElementById("brief-close")?.addEventListener("click",()=>document.getElementById("customer-brief").close());</script>';
}
