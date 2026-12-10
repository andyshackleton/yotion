import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {getWebsite} from "../../../../../lib/yotion-website-repository";
import {loadCustomerReconciliation} from "../../../../../lib/yotion-admin-customer-reconciliation";
import {customerWorkspaceShell,websiteWorkspaceNavigation} from "../../../../../lib/yotion-admin-workspace";
export const dynamic="force-dynamic";
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
const display=(v:unknown)=>esc(v==null||v===""?"Not supplied":typeof v==="object"?JSON.stringify(v,null,2):v);
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return new NextResponse("Not found",{status:404});
 const site=await getWebsite(id);
 if(!site)return new NextResponse("Not found",{status:404});
 let body:string,status=200;
 try{
  const result=await loadCustomerReconciliation(id);
  if(!result){body='<section class="panel"><h2>Reconciliation unavailable</h2><p>A converted demonstration, valid original facts and a submitted customer brief are required. No content has been changed.</p></section>';status=409;}
  else{
   const {proposal}=result;
   const outcome=request.nextUrl.searchParams.get("result");
   const messages:Record<string,string>={prepared:"Customer website prepared. Review the proposed content before accepting.","prepare-failed":"Website preparation failed. Please retry. Existing content is unchanged.",accepted:"Reconciliation accepted. Manual review items still require attention.",stale:"The website or customer facts have changed. Review the refreshed proposal before accepting.",invalid:"Explicit confirmation is required. Review the proposal and try again.",failed:"Acceptance could not be confirmed. Review the current website and proposal before retrying."};
   const feedback=outcome&&Object.prototype.hasOwnProperty.call(messages,outcome)?'<p role="status" class="reconciliation-feedback">'+esc(messages[outcome])+'</p>':"";
   const acceptance=!result.prepared?'<p>Prepare the customer website before acceptance.</p>':proposal.changes.length?'<form method="post" action="/admin/websites/'+esc(id)+'/reconciliation/accept" class="reconciliation-accept"><input type="hidden" name="fingerprint" value="'+esc(result.fingerprint)+'"><p>Acceptance updates the existing website configuration. If the website is already published, these changes may become visible immediately. Manual review items are not resolved by acceptance.</p><label><input type="checkbox" name="confirm" value="yes" required> I have reviewed the proposed changes and confirm they should be applied.</label><button class="button" type="submit">Accept reconciliation</button></form>':'<p class="muted">There are no automatic changes to accept. Complete any outstanding manual review items.</p>';
   const prepareForm='<form method="post" action="/admin/websites/'+esc(id)+'/reconciliation/prepare" onsubmit="this.querySelector(\'button\').disabled=true;this.querySelector(\'button\').textContent=\'Preparing website…\'"><button class="button" type="submit">'+(result.kind==="outreach"?"Generate website copy":result.prepared?"Regenerate customer website":"Prepare customer website")+'</button></form>';
   const previewLink=result.prepared?'<p><a class="button" href="/admin/websites/'+esc(id)+'/preview?reconciliation=1">2. Preview proposed website</a></p>':'<p class="muted">2. Preview becomes available after preparation.</p>';
   body='<section class="panel"><h2>Customer reconciliation</h2>'+feedback+'<div class="reconciliation-steps"><h3>1. Prepare customer website</h3><p>'+ (result.kind==="outreach"?"The submitted details are ready to preview. You can generate copy before reviewing.":result.prepared?"Preparation complete. Regenerate only if you want replacement copy.":"Generate customer-specific content from the submitted brief.")+'</p>'+prepareForm+'<h3>2. Review the proposed website</h3>'+previewLink+'<h3>3. Accept after reviewing</h3>'+acceptance+'</div>'+'<p class="muted">The proposal below is not saved until accepted.</p><h3>Proposed changes ('+proposal.changes.length+')</h3>'+
    (proposal.changes.length?'<div class="reconciliation-table"><table><thead><tr><th scope="col">Field</th><th scope="col">Existing</th><th scope="col">Proposed</th></tr></thead><tbody>'+proposal.changes.map(c=>'<tr><th scope="row">'+esc(c.field)+'</th><td>'+display(c.before)+'</td><td>'+display(c.after)+'</td></tr>').join("")+'</tbody></table></div>':'<p>No automatic changes proposed.</p>')+
    '<h3>Items requiring manual review ('+proposal.reviewItems.length+')</h3><ul>'+proposal.reviewItems.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul><h3>Preserved content</h3><p>Fields not listed as proposed changes are retained. Review items are not applied automatically.</p></section>';
  }
 }catch{body='<section class="panel"><h2>Reconciliation unavailable</h2><p>Customer facts could not be loaded. No content has been changed.</p></section>';status=503;}
 return new NextResponse(customerWorkspaceShell({id,school:site.school_name,active:"reconciliation",status:site.status,navigation:websiteWorkspaceNavigation(id,site.request_id,site.order_reference,site.order_test),body,styles:".reconciliation-table{overflow-x:auto}.reconciliation-table table{width:100%;border-collapse:collapse;text-align:left}.reconciliation-table th,.reconciliation-table td{padding:12px;border-bottom:1px solid var(--line);vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}.workspace-content li{margin:8px 0}.reconciliation-accept{border-top:1px solid var(--line);margin-top:24px;padding-top:16px}.reconciliation-accept label{display:flex;align-items:flex-start;gap:8px;margin:16px 0}.reconciliation-accept button{border:0;cursor:pointer}.reconciliation-feedback{padding:12px;border:1px solid var(--line);border-radius:8px}"}),{status,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"}});
}
