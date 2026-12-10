import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../../../lib/yotion-admin-csrf";
import {getWebsite,saveWebsite} from "../../../../../lib/yotion-website-repository";
import {isWebsiteConfig,savedAssistantLabel} from "../../../../../lib/yotion-website-config";
import {customerWorkspaceShell,websiteWorkspaceNavigation} from "../../../../../lib/yotion-admin-workspace";
export const dynamic="force-dynamic";
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
const fallback="I don’t have a confirmed answer to that question. Please use the enquiry form to ask the instructor.";
const back=(r:NextRequest,id:string,result:string)=>NextResponse.redirect(new URL("/admin/websites/"+id+"/assistant?save="+result,r.url),303);
export async function GET(request:NextRequest,context:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await context.params;if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Invalid request",{status:400});
 const demo={data:await getWebsite(id),error:false};
 if(demo.error)return new NextResponse("Unable to load assistant",{status:500});
 if(!demo.data||!isWebsiteConfig(demo.data.config))return NextResponse.redirect(new URL("/admin/websites/"+id,request.url));
 const cfg=demo.data.config,assistant=cfg.assistant,base="/admin/websites/"+id;
 const message=request.nextUrl.searchParams.get("save");
 const body='<style>.assistant-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(260px,1fr);gap:14px}.assistant-panel{background:white;border:1px solid var(--line);border-radius:14px;padding:16px}.assistant-panel h2{margin:0 0 8px}.assistant-panel label{display:block;margin:14px 0 6px;font-weight:600;font-size:13px}.assistant-panel input[type=text],.assistant-panel textarea{width:100%;border:1px solid #c4d2cb;border-radius:9px;padding:10px;font:inherit}.assistant-panel textarea{min-height:110px}.assistant-panel button{background:var(--brand);border:0;border-radius:9px;padding:8px 14px;color:white;font:600 13px/1.4 var(--yotion-font);min-height:36px;cursor:pointer}.assistant-panel .check{display:flex;align-items:center;gap:10px}.assistant-panel .check input{width:auto}.assistant-panel .check label{margin:0}.assistant-panel p{color:var(--muted)}.assistant-panel h2{font-size:16px}.assistant-panel .assistant-state{font-size:20px;font-weight:600;color:var(--brand);margin:8px 0}.assistant-panel hr{border:0;border-top:1px solid var(--line);margin:16px 0}@media(max-width:800px){.assistant-grid{grid-template-columns:1fr}}</style><div><h2>Assistant settings</h2><p class="muted">Configure how the website assistant greets visitors and responds when an answer is not confirmed. Knowledge entries are managed separately.</p></div>'+(message?'<p role="status">'+(message==="saved"?"Assistant settings saved.":"Unable to save assistant settings.")+'</p>':"")+'<div class="assistant-grid"><section class="assistant-panel"><h2>Configuration</h2><form method="post" action="'+base+'/assistant"><div class="check"><input id="enabled" type="checkbox" name="enabled" '+(assistant.enabled?"checked":"")+'><label for="enabled">Enable website assistant</label></div><label for="display_name">Assistant display name</label><input type="text" id="display_name" name="display_name" maxlength="60" value="'+esc(savedAssistantLabel(cfg))+'" placeholder="Ask your instructor"><p>Shown on the floating button and chat window. Leave blank to use the default.</p><label for="welcome">Welcome message</label><textarea id="welcome" name="welcome" maxlength="300">'+esc(assistant.welcomeMessage||"")+'</textarea><label for="fallback">Response when no answer is confirmed</label><textarea id="fallback" name="fallback" maxlength="500">'+esc(assistant.fallbackMessage||fallback)+'</textarea><p>These settings do not change approved knowledge or unanswered questions.</p><button type="submit">Save assistant settings</button></form></section><aside class="assistant-panel"><h2>Assistant status</h2><p class="assistant-state">'+(assistant.enabled?"Enabled":"Disabled")+'</p><hr><h2>Assistant knowledge</h2><p>'+esc((assistant.knowledge||[]).filter((x:{approved:boolean})=>x.approved).length)+' approved entries are available to the assistant.</p><a class="button" href="'+base+'/knowledge">Manage knowledge base</a><h2 style="margin-top:20px">Test the customer experience</h2><p>Open the private website preview to test the actual assistant.</p><a href="'+base+'/preview" target="_blank" rel="noopener noreferrer">Open website preview</a></aside></div>';
 return new NextResponse(customerWorkspaceShell({id,school:String(demo.data.school_name||"Customer"),active:"assistant",navigation:websiteWorkspaceNavigation(id,demo.data.request_id,demo.data.order_reference,demo.data.order_test),status:String(demo.data.status||"draft"),body}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Frame-Options":"DENY"}});
}
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await context.params;if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Invalid request",{status:400});
 const form=await request.formData(),welcome=String(form.get("welcome")||"").trim(),response=String(form.get("fallback")||"").trim();
 const displayName=String(form.get("display_name")||"").trim();
 if(displayName.length>60||welcome.length>300||response.length>500)return back(request,id,"invalid");
 const demo={data:await getWebsite(id),error:false};
 if(demo.error||!isWebsiteConfig(demo.data?.config))return back(request,id,"failed");
 const cfg=structuredClone(demo.data.config);cfg.assistant.enabled=form.has("enabled");if(form.has("display_name")){cfg.assistant.displayName=displayName||undefined;delete cfg.hero.assistantCtaLabel;}cfg.assistant.welcomeMessage=welcome;cfg.assistant.fallbackMessage=response||fallback;
 const saved=await saveWebsite(id,cfg);
 return back(request,id,!saved?"failed":"saved");
}
