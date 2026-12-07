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
   body='<section class="panel"><h2>Customer reconciliation</h2><p class="muted">Read-only proposal. No website changes have been applied.</p><h3>Proposed changes ('+proposal.changes.length+')</h3>'+
    (proposal.changes.length?'<div class="reconciliation-table"><table><thead><tr><th scope="col">Field</th><th scope="col">Existing</th><th scope="col">Proposed</th></tr></thead><tbody>'+proposal.changes.map(c=>'<tr><th scope="row">'+esc(c.field)+'</th><td>'+display(c.before)+'</td><td>'+display(c.after)+'</td></tr>').join("")+'</tbody></table></div>':'<p>No automatic changes proposed.</p>')+
    '<h3>Items requiring manual review ('+proposal.reviewItems.length+')</h3><ul>'+proposal.reviewItems.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul><h3>Preserved content</h3><p>Fields not listed as proposed changes are retained. Review items are not applied automatically.</p><p><a class="button" href="/admin/websites/'+esc(id)+'/preview?reconciliation=1">Preview proposed website</a></p><p class="muted">Acceptance is not yet available.</p></section>';
  }
 }catch{body='<section class="panel"><h2>Reconciliation unavailable</h2><p>Customer facts could not be loaded. No content has been changed.</p></section>';status=503;}
 return new NextResponse(customerWorkspaceShell({id,school:site.school_name,active:"reconciliation",status:site.status,navigation:websiteWorkspaceNavigation(id,site.request_id,site.order_reference,site.order_test),body,styles:".reconciliation-table{overflow-x:auto}.reconciliation-table table{width:100%;border-collapse:collapse;text-align:left}.reconciliation-table th,.reconciliation-table td{padding:12px;border-bottom:1px solid var(--line);vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}.workspace-content li{margin:8px 0}"}),{status,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"}});
}
