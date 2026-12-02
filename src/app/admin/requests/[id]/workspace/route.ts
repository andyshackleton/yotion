import {adminIcon} from "../../../../../lib/yotion-admin-icons";
import {ageLabel} from "../../../../../lib/yotion-admin-queue-overview";
import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {db} from "../../../../../lib/yotion-db";
import {customerWorkspaceShell,websiteWorkspaceNavigation} from "../../../../../lib/yotion-admin-workspace";
import {isWebsiteConfig} from "../../../../../lib/yotion-website-config";
export const dynamic="force-dynamic";
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
const displayDate=(v:unknown)=>{const d=new Date(String(v||""));return Number.isNaN(d.getTime())?"—":new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"Europe/London"}).format(d)};
export async function GET(request:NextRequest,context:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await context.params;if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Invalid request",{status:400});
 const [req,demo]=await Promise.all([db().rpc("yotion_admin_get_demo_request",{p_id:id}),db().rpc("yotion_admin_get_website_demo",{p_request_id:id})]);
 if(req.error||demo.error)return new NextResponse("Unable to load customer workspace",{status:500});
 const record=req.data?.request;if(!record)return new NextResponse("Customer not found",{status:404});
 const events=(req.data?.events||[]) as Array<Record<string,unknown>>;
 const school=String(demo.data?.school_name||record.school||"Customer"),base="/admin/requests/"+id;
 const websiteBase=demo.data?.id?"/admin/websites/"+encodeURIComponent(String(demo.data.id)):"";
 const cfg=isWebsiteConfig(demo.data?.config)?demo.data.config:null;
 const knowledge: Array<{approved:boolean}>=cfg?.assistant.knowledge||[];
 const status=String(record.status||"received");
 const isClosed=["sent","converted","declined","activated"].includes(status);
 const published=demo.data?.status==="published";
 const next=!demo.data ? {title:"Create the website draft",description:"Create a private draft using the customer information already supplied.",link:base+"/workspace",label:"Create website draft"} :
   !published ? {title:"Review and prepare the website",description:"Check the lessons, instructor details and contact routes before publishing.",link:websiteBase+"/website",label:"Open website editor"} :
   {title:"Send the private demo link",description:"Review the published demo and deliver it to the customer.",link:base,label:"Manage demonstration delivery"};
 const facts=[["Contact",record.name],["Email",record.email],["Teaching area",record.postcode],
   ["Existing website",record.current_website||record.website],["Preferred colour",record.brand_colour||record.preferred_brand_colour||cfg?.branding.colour]];
 const readiness=[{label:"Customer request received",done:true,url:base+"/workspace"},{label:"Website draft created",done:!!websiteBase,url:websiteBase?websiteBase+"/website":base+"/workspace"},{label:"Website configuration initialised",done:!!cfg,url:websiteBase?websiteBase+"/website":base+"/workspace"},{label:"Demonstration approved for delivery",done:published,url:base},{label:"Demonstration delivered",done:status==="sent"||status==="converted"||status==="activated"||events.some(e=>e.status==="sent"),url:base}];
 const completed=readiness.filter(t=>t.done).length;
 const percent=Math.round(completed/readiness.length*100);
 const body=`<div class="request-overview">${request.nextUrl.searchParams.get("demo")==="failed"?'<p role="alert">Unable to create draft. Please retry.</p>':""}
   <div class="overview-metrics"><section class="panel metric"><span class="metric-label">${adminIcon("brief")} Website status</span><strong>${published?"Demo ready":websiteBase?"Draft":"Pending"}</strong><small>${cfg?"Configuration initialised":"Configuration pending"}</small></section><section class="panel metric"><span class="metric-label">${adminIcon("check")} Readiness</span><strong>${percent}%</strong><small>${completed} of ${readiness.length} milestones</small></section><section class="panel metric"><span class="metric-label">${adminIcon("clock")} Request age</span><strong>${esc(ageLabel(new Date(String(record.created_at)).getTime()))}</strong><small>Received ${esc(displayDate(record.created_at))}</small></section></div>
   ${isClosed ? "" : `<section class="next-work"><div><p>Next action</p><h2>${next.title}</h2><p>${next.description}</p></div>${!demo.data?`<form method="post" action="${base}/demo"><input type="hidden" name="action" value="create"><input type="hidden" name="automatic" value="1"><button class="button" type="submit">Create website draft</button></form>`:`<a class="button" href="${next.link}">${next.label}</a>`}</section>`}
   <div class="grid"><div class="overview-main">
     <section class="panel"><h2>Request brief</h2>
       <dl class="brief-grid">${facts.filter(([,value])=>value).map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>
       ${record.notes ? `<div class="notes"><h3>Customer notes</h3><p>${esc(record.notes)}</p></div>` : ""}
       <a href="${base}">Manage request details</a>
     </section>
     <section class="panel"><h2>Recent activity</h2>${events.length ? events.slice(0,5).map(event=>`<div class="activity"><strong>${esc(String(event.status||"Update").replace(/_/g," "))}</strong>
       <small>${esc(displayDate(event.created_at))}</small>${event.note ? `<div>${esc(event.note)}</div>` : ""}</div>`).join("") : '<p class="muted">No updates recorded.</p>'}</section>
   </div><aside class="overview-main">
     <section class="panel"><h2>Demonstration readiness</h2><p class="muted">${readiness.filter(t=>t.done).length} of ${readiness.length} milestones completed</p><progress max="${readiness.length}" value="${readiness.filter(t=>t.done).length}" style="width:100%;accent-color:var(--brand)"></progress>${readiness.map(t=>`<a class="task" href="${esc(t.url)}"><span class="milestone-icon ${t.done?"complete":""}">${adminIcon(t.done?"check":"circle")}</span><strong>${esc(t.label)}</strong><small>${t.done?"Complete":"Pending"}</small></a>`).join("")}<p class="muted">Review content, branding, media and assistant before approving delivery.</p></section><section class="panel"><h2>Demo at a glance</h2><dl class="meta">
       <dt>Received</dt><dd>${esc(displayDate(record.created_at))}</dd><dt>Website</dt><dd>${published ? "Published demo" : demo.data ? "Private draft" : "Draft pending"}</dd>
       <dt>Knowledge</dt><dd>${knowledge.filter(item=>item.approved).length} of ${knowledge.length} entries approved</dd></dl>
       ${demo.data ? `<a class="button" href="${websiteBase}/preview-v2" target="_blank" rel="noopener noreferrer">Preview website</a>` : ""}
     </section>
   </aside></div></div>`;
 const styles=`
 .overview-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:16px}.metric{display:flex;flex-direction:column;gap:5px}.metric-label{display:flex;align-items:center;gap:7px;color:var(--muted);font-size:12px}.metric-label svg{color:var(--brand)}.metric strong{font-size:24px;line-height:1.2;font-weight:600}.metric small{color:var(--muted);font-size:12px}.request-overview .task{justify-content:flex-start;gap:8px}.request-overview .task strong{flex:1;font-size:13px;font-weight:500}.milestone-icon{display:flex;color:#89968f}.milestone-icon.complete{color:var(--brand)}.request-overview progress{height:8px;appearance:none;border:0;border-radius:99px;overflow:hidden;background:#e7ece9}.request-overview progress::-webkit-progress-bar{background:#e7ece9}.request-overview progress::-webkit-progress-value{background:var(--brand);border-radius:99px}.request-overview progress::-moz-progress-bar{background:var(--brand)}@media(max-width:600px){.overview-metrics{grid-template-columns:1fr}}

  .next-work{display:flex;align-items:center;justify-content:space-between;gap:1rem 2rem;flex-wrap:wrap;background:#203a34;color:white;border-radius:10px;padding:1.15rem 1.35rem;margin-bottom:1rem}
  .next-work h2{margin:.2rem 0;font-size:1.45rem}.next-work p{margin:0;color:#dfebe2}.next-work p:first-child{font-size:.85rem;font-weight:700;color:#cfe77a}
  .next-work .button{background:#cfe77a;color:#172e2b}.overview-main{display:grid;gap:1rem;align-content:start;min-width:0}
  .brief-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));gap:.85rem;margin:1rem 0}
  .brief-grid dt{font-size:.85rem;color:var(--muted)}.brief-grid dd{margin:.1rem 0;font-weight:700;overflow-wrap:anywhere}
  .notes{border-top:1px solid var(--line);padding:.8rem 0}.notes h3{margin:0;font-size:1rem}.notes p{margin:.35rem 0;white-space:pre-wrap;overflow-wrap:anywhere}
 `;
 return new NextResponse(customerWorkspaceShell({id,school,active:"overview",navigation:websiteBase?websiteWorkspaceNavigation(String(demo.data.id),id):{section:"demos",back:"/admin/demo-requests",items:[["overview","Overview",base+"/workspace"],["delivery","Request and delivery",base]]},status:status.replace(/_/g," "),body,styles}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Frame-Options":"DENY"}});
}
