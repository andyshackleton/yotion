import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {getWebsite} from "../../../../../lib/yotion-website-repository";
import {loadCustomerReconciliation} from "../../../../../lib/yotion-admin-customer-reconciliation";
import {customerWorkspaceShell,websiteWorkspaceNavigation} from "../../../../../lib/yotion-admin-workspace";
export const dynamic="force-dynamic";
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
const labels:Record<string,string>={faq:"Frequently asked questions",seo:"Search title and description",hero:"Homepage introduction",teachingAreas:"Teaching areas and hours",customColourHex:"Brand colour",primaryCtaLabel:"Enquiry button text",primaryCtaTarget:"Enquiry button destination",enabled:"Enabled",items:"Entries",assistant:"AI assistant"};
function label(key:string){return labels[key]??key.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());}
function entries(value:unknown):Record<string,unknown>{
 if(Array.isArray(value))return Object.fromEntries(value.map((item,i)=>[String(i+1),item]));
 return value&&typeof value==="object"?value as Record<string,unknown>:{};
}
function differences(before:unknown,after:unknown,path:string[]=[]):string[]{
 if(before===after)return [];
 if((before&&typeof before==="object")||(after&&typeof after==="object")){
  const old=entries(before),next=entries(after);
  const keys=[...new Set([...Object.keys(old),...Object.keys(next)])];
  if(keys.length)return keys.flatMap(key=>{
   const item=entries(next[key]??old[key]);
   const name=Array.isArray(before)||Array.isArray(after)?item.question??item.day??item.title:null;
   return differences(old[key],next[key],[...path,typeof name==="string"?name:label(key)]);
  });
 }
 const show=(value:unknown,missing:string)=>value==null||value===""?missing:typeof value==="object"?"Empty":value===true?"Yes":value===false?"No":esc(value);
 return ['<div class="change"><strong>'+esc(path.join(" › ")||"Value")+'</strong><div><small>Current</small>'+show(before,"Empty")+'</div><div><small>After applying</small>'+show(after,"Cleared")+'</div></div>'];
}
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return new NextResponse("Not found",{status:404});
 const site=await getWebsite(id);
 if(!site)return new NextResponse("Not found",{status:404});
 let body:string,status=200;
 try{
  const result=await loadCustomerReconciliation(id);
  if(!result && request.nextUrl.searchParams.get("result")==="accepted"){
   body='<section class="panel"><h2>Website after review</h2><p>The reconciliation proposal is closed. Open the website preview to check the saved content.</p><a class="button" href="/admin/websites/'+esc(id)+'/preview">Preview saved website</a></section>';
  }else if(!result){body='<section class="panel"><h2>Reconciliation unavailable</h2><p>A converted demonstration, valid original facts and a submitted customer brief are required. No content has been changed.</p></section>';status=409;}
  else{
   const {proposal}=result;
   const outcome=request.nextUrl.searchParams.get("result");
   const messages:Record<string,string>={prepared:"Customer website prepared. Review the proposed content before accepting.","prepare-failed":"Website preparation failed. Please retry. Existing content is unchanged.",accepted:"Reconciliation accepted. Manual review items still require attention.",stale:"The website or customer facts have changed. Review the refreshed proposal before accepting.",invalid:"Explicit confirmation is required. Review the proposal and try again.",failed:"Acceptance could not be confirmed. Review the current website and proposal before retrying."};
   const feedback=outcome&&Object.prototype.hasOwnProperty.call(messages,outcome)?'<p role="status" class="reconciliation-feedback">'+esc(messages[outcome])+'</p>':"";
   const base="/admin/websites/"+esc(id);
   const current=entries(result.expected.p_expected_config), proposed=entries(proposal.config);
   const sections=[...new Set([...Object.keys(current),...Object.keys(proposed)])].flatMap(key=>{
    const rows=differences(current[key],proposed[key]);
    return rows.length?['<details class="section-diff"><summary>'+esc(label(key))+' <small>('+rows.length+')</small></summary>'+rows.join("")+'</details>']:[];
   });
   const draft=site.status==="draft";
   const generate='<form method="post" action="'+base+'/reconciliation/prepare" onsubmit="const b=this.querySelector(&quot;button&quot;);b.disabled=true;b.textContent=&quot;Generating…&quot;"><button class="button">Generate website wording</button></form>';
   const review=result.prepared?'<a class="button" href="'+base+'/preview?reconciliation=1">Preview proposed website</a><details class="wording"><summary>Generate alternative wording</summary><p>Generate fresh wording from the customer brief. This replaces any generated wording in the proposal. Preview it again before applying.</p>'+generate+'</details>':'<p>Generate wording from the submitted brief to prepare the preview.</p>'+generate;
   const manual=proposal.reviewItems.length?'<section class="panel"><h3>Check separately</h3><p>These items need a manual decision even after you apply the proposal.</p><ul>'+proposal.reviewItems.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul></section>':"";
   const applyLabel=draft?"Apply to draft":"Apply website changes";
   const apply=result.prepared&&sections.length?'<section class="panel"><h3>'+applyLabel+'</h3><p>'+(draft?"This saves the reviewed proposal to the existing draft. Publishing is a separate step.":"This saves the proposal to the existing website. On a published site, visitors may see the changes immediately.")+'</p><form method="post" action="'+base+'/reconciliation/accept" class="reconciliation-accept"><input type="hidden" name="fingerprint" value="'+esc(result.fingerprint)+'"><label><input type="checkbox" name="confirm" value="yes" required> I have reviewed the proposal and approve these changes.</label><button class="button">'+applyLabel+'</button></form></section>':"";
   body='<div class="reconcile">'+feedback+'<section class="panel"><h2>Review the customer brief against the website</h2><p>'+(result.prepared?"Open the preview to see how the customer’s details will appear. You can leave this page and keep the current website as it is.":"Prepare the proposal, then review the website before applying changes.")+'</p>'+review+'</section><section class="panel"><h3>What will change</h3>'+(sections.length?'<p>Open a section to compare the current and proposed values. Cleared values will be removed when you apply.</p>'+sections.join(""):'<p>The website already matches the proposal.</p>')+'</section>'+manual+apply+'</div>';
  }
 }catch{body='<section class="panel"><h2>Reconciliation unavailable</h2><p>Customer facts could not be loaded. No content has been changed.</p></section>';status=503;}
 return new NextResponse(customerWorkspaceShell({id,school:site.school_name,active:"reconciliation",status:site.status,navigation:websiteWorkspaceNavigation(id,site.request_id,site.order_reference,site.order_test),body,styles:".reconcile{display:grid;gap:16px;max-width:960px}.reconcile h2,.reconcile h3{margin-top:0}.section-diff,.wording{border-top:1px solid var(--line);padding:12px 0}.wording{margin-top:16px}.reconcile summary{cursor:pointer;font-weight:650}.change{display:grid;grid-template-columns:minmax(8rem,.7fr) 1fr 1fr;gap:12px;padding:12px 0;overflow-wrap:anywhere}.change small{display:block;color:#50645d}.change div{white-space:pre-line}@media(max-width:650px){.change{grid-template-columns:1fr}.change strong{margin-top:8px}}.reconciliation-table{overflow-x:auto}.reconciliation-table table{width:100%;border-collapse:collapse;text-align:left}.reconciliation-table th,.reconciliation-table td{padding:12px;border-bottom:1px solid var(--line);vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}.workspace-content li{margin:8px 0}.reconciliation-accept{border-top:1px solid var(--line);margin-top:24px;padding-top:16px}.reconciliation-accept label{display:flex;align-items:flex-start;gap:8px;margin:16px 0}.reconciliation-accept button{border:0;cursor:pointer}.reconciliation-feedback{padding:12px;border:1px solid var(--line);border-radius:8px}"}),{status,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"}});
}
