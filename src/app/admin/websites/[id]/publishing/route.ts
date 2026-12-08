import {validCustomHostname,connectCustomDomain,customDomainConfiguration,verifyCustomHosting} from "../../../../../lib/yotion-custom-domain";
import {publicationContentIssues} from "../../../../../lib/yotion-publication-readiness";
import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../../../lib/yotion-admin-csrf";
import {getWebsite,publishWebsite} from "../../../../../lib/yotion-website-repository";
import {customerWorkspaceShell,websiteWorkspaceNavigation} from "../../../../../lib/yotion-admin-workspace";
import {db} from "../../../../../lib/yotion-db";
import {isWebsiteConfig} from "../../../../../lib/yotion-website-config";
export const dynamic="force-dynamic";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await params;if(!uuid.test(id))return new NextResponse("Not found",{status:404});
 const website=await getWebsite(id);if(!website)return new NextResponse("Not found",{status:404});
 const {data,error}=await db().rpc("yotion_admin_list_website_domains",{p_website_id:id});
 if(error)return new NextResponse("Unable to retrieve domains",{status:503});
 const domains=(Array.isArray(data)?data:[]) as {hostname:string;is_primary:boolean;verification_status:string;domain_type:string}[];
 const customPanels=await Promise.all(domains.filter(d=>d.domain_type==="custom").map(async d=>{
  let instructions="Hosting configuration unavailable. Retry connection.";
  try{const {domain,config}=await customDomainConfiguration(d.hostname);const records:string[]=[];const labels=d.hostname.split(".");const apex=domain.apexName===d.hostname;const name=apex?"@":domain.apexName&&d.hostname.endsWith("."+domain.apexName)?d.hostname.slice(0,-domain.apexName.length-1):d.hostname;const ips=config.recommendedIPv4?.[0]?.value;const cname=config.recommendedCNAME?.[0]?.value;if(apex&&Array.isArray(ips))for(const ip of ips)records.push("A | "+name+" | "+ip);else if(!apex&&typeof cname==="string")records.push("CNAME | "+name+" | "+cname);for(const v of domain.verification||[])records.push(String(v.type)+" | "+String(v.domain)+" | "+String(v.value));instructions=records.length?"At your DNS provider, add the following records (Type | Name | Value):\n"+records.join("\n")+"\nRemove conflicting records for this hostname only. Keep email records unchanged. Then select Verify connection.":"No DNS instructions returned; retry connection.";}catch{}
  return '<details '+(d.verification_status==='verified'?'':'open')+'><summary>'+esc(d.hostname)+' — '+esc(d.verification_status)+'</summary><p>DNS records supplied by hosting provider:</p><pre style="white-space:pre-wrap">'+esc(instructions)+'</pre><form method="post"><input type="hidden" name="hostname" value="'+esc(d.hostname)+'"><button class="button" name="action" value="connect-custom">Retry connection</button> <button class="button" name="action" value="verify-custom">Verify connection</button></form></details>';
 }));
 const config=isWebsiteConfig(website.config)?website.config:null;
 const contentIssues=publicationContentIssues(website.config);
 const internal=await db().rpc("yotion_internal_launch_account",{p_website_id:id});
 const internalAccount=!internal.error&&internal.data===true;
 const canPublish=internalAccount&&contentIssues.length===0&&domains.some(d=>d.is_primary&&d.verification_status==="verified");
 const checks=[["Internal launch account authorised",internalAccount],["Content safeguards satisfied",contentIssues.length===0],["Website configuration saved",!!config],["Contact email configured",!!config?.contact.email?.includes("@")],["Primary domain verified",domains.some(d=>d.is_primary&&d.verification_status==="verified")]] as const;
 const base="/admin/websites/"+id;
 const result=request.nextUrl.searchParams.get("result");
 const notice=result?'<p role="status">'+(({saved:"Publication or domain status updated.",invalid:"Enter a valid, non-reserved subdomain.",ineligible:"A linked paid or test order is required.",unavailable:"Subdomain unavailable or this website already has an approved address.",database:"Domain database operation failed. Please retry.",https:"HTTPS verification failed. Check hosting connectivity and retry.",probe:"HTTPS endpoint returned an unexpected response.",verifydb:"HTTPS succeeded but saving verification failed.",network:"Server could not reach the HTTPS endpoint.",custominvalid:"Enter a valid customer-owned hostname.",hosting:"Hosting connection is not ready. Review DNS instructions and retry."} as Record<string,string>)[result]||"Publication action rejected or unavailable.")+'</p>':"";
 const body='<h2 style="margin:0 0 4px;font-size:20px">Publishing</h2><p class="muted">Review the website, connect its addresses and approve publication.</p>'+notice+'<section class="panel publish-next"><h2>Next action</h2><p>'+esc(website.status==='published'?'Website is live. Check the public addresses and test enquiry delivery.':!domains.some(d=>d.is_primary&&d.verification_status==='verified')?'Connect and verify the primary domain.':contentIssues.length?'Resolve the website readiness issues below.':canPublish?'Preview the website, then confirm the final review in step 4.':'Publication eligibility is not yet satisfied.')+'</p></section><div class="publication-grid">'+'<section class="panel"><h2>1. Review website readiness</h2>'+checks.map(([label,done])=>'<p>'+ (done?"✓":"○")+' '+esc(label)+'</p>').join("")+contentIssues.map(issue=>'<p role="status">• '+esc(issue)+'</p>').join("")+'<p class="muted">'+(internalAccount?"Internal launch acceptance account — no live payment required.":"A linked live paid order is required. General publication remains disabled pending subscription checks.")+'</p><a class="button" href="'+base+'/preview" target="_blank" rel="noopener noreferrer">Preview website</a></section><section class="panel"><h2>2. Confirm website addresses</h2>'+ (domains.length?'<dl class="domain-list">'+domains.map(d=>'<dt>'+esc(d.hostname)+'</dt><dd>'+esc(d.verification_status)+(d.is_primary?" · Primary":"")+'</dd>').join("")+'</dl>':'<p>No domains associated.</p>')+(domains.some(d=>d.domain_type==='yotion_subdomain')?'':'<form method="post"><label for="subdomain">Approve Yotion subdomain</label><p><input id="subdomain" name="subdomain" required maxlength="63" pattern="[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?" placeholder="school-name">.yotion.co.uk</p><button class="button" name="action" value="reserve-subdomain">Approve subdomain</button></form><p class="muted">Approval reserves the address without publishing the website. HTTPS verification is required before publication.</p>')+domains.filter(d=>d.domain_type==="yotion_subdomain").map(d=>'<form method="post"><input type="hidden" name="hostname" value="'+esc(d.hostname)+'"><button class="button" name="action" value="verify-subdomain">Verify HTTPS</button></form>').join("")+'</section><section class="panel"><h2>3. Connect customer-owned domains</h2><p>Enter a domain already owned by the customer.</p><form method="post"><input name="hostname" required placeholder="example.co.uk" maxlength="253"><button class="button" name="action" value="connect-custom">Connect domain</button></form>'+customPanels.join("")+'</section><section class="panel"><h2>4. Approve publication</h2><p>Stored website status: '+esc(website.status)+'</p><form method="post">'+(website.status==="published"&&(internalAccount||(website.order_reference&&!website.order_test))?'<button class="button" name="action" value="unpublish" onclick="return confirm(&quot;Unpublish this website?&quot;)">Unpublish website</button>':canPublish?'<label><input type="checkbox" name="reviewed" required> I have reviewed the website content, photographs and contact details and approve public publication.</label><p><button class="button" name="action" value="publish-internal">Publish website</button></p>':'<button class="button" disabled title="Publication readiness checks must be completed">Publish website</button>')+'</form></section></div>';
 return new NextResponse(customerWorkspaceShell({id,school:website.school_name,active:"publishing",status:website.status,navigation:websiteWorkspaceNavigation(id,website.request_id,website.order_reference,website.order_test),body,styles:".publication-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}.publish-next{margin-bottom:16px;border-left:4px solid var(--brand)}.domain-list{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px 20px;margin:16px 0}.domain-list dt{overflow-wrap:anywhere;min-width:0}.domain-list dd{margin:0;text-align:right}.publication-grid details{margin:12px 0;padding:12px;border:1px solid var(--line);border-radius:8px}.publication-grid summary{cursor:pointer;overflow-wrap:anywhere}.publication-grid pre{overflow-wrap:anywhere}.publication-grid input:not([type=checkbox]){max-width:100%}.publication-grid .panel:last-child{grid-column:1/-1}@media(max-width:800px){.publication-grid{grid-template-columns:1fr}}.panel button{border:0;cursor:pointer}.panel button:disabled{opacity:.5;cursor:not-allowed}"}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Frame-Options":"DENY"}});
}
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await params;if(!uuid.test(id))return new NextResponse("Not found",{status:404});
 const form=await request.formData();
 if(form.get("action")==="connect-custom"||form.get("action")==="verify-custom"){
  const hostname=String(form.get("hostname")||"").trim().toLowerCase();
  let outcome="custominvalid";
  if(validCustomHostname(hostname)){
   const reserved=await db().rpc("yotion_admin_reserve_custom_domain",{p_website_id:id,p_hostname:hostname});
   outcome=reserved.error?"database":reserved.data!==true?"unavailable":"hosting";
   if(reserved.data===true&&!reserved.error){try{
    if(form.get("action")==="connect-custom"){await connectCustomDomain(hostname);outcome="saved";}
    else if(await verifyCustomHosting(hostname)){const verified=await db().rpc("yotion_admin_verify_custom_domain",{p_website_id:id,p_hostname:hostname});outcome=!verified.error&&verified.data===true?"saved":"verifydb";}
   }catch{outcome="hosting";}}
  }
  return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing?result="+outcome,request.url),303);
 }
 if(form.get("action")==="reserve-subdomain"){
  const label=String(form.get("subdomain")||"").trim().toLowerCase();
  const website=await getWebsite(id);
  let outcome="invalid";
  if(/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(label)&&!["www","sample","demo","admin","api","mail","smtp","autodiscover","ftp","status","support","assets"].includes(label)){
   if(!website?.order_reference)outcome="ineligible";
   else {const {data,error}=await db().rpc("yotion_admin_reserve_subdomain",{p_website_id:id,p_label:label});outcome=error?"database":data===true?"saved":"unavailable";}
  }
  return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing?result="+outcome,request.url),303);
 }
 if(form.get("action")==="verify-subdomain"){
  const hostname=String(form.get("hostname")||"");
  const domains=await db().rpc("yotion_admin_list_website_domains",{p_website_id:id});
  let outcome=domains.error?"database":"unavailable";
  if(/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?[.]yotion[.]co[.]uk$/.test(hostname)&&!domains.error&&Array.isArray(domains.data)&&domains.data.some((d:{hostname:string;domain_type:string})=>d.hostname===hostname&&d.domain_type==="yotion_subdomain")){
   try{
    const response=await fetch("https://"+hostname+"/.well-known/yotion-host",{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8000)});
    if(response.ok&&response.headers.get("x-yotion-host")===hostname){
     const result=await db().rpc("yotion_admin_verify_subdomain",{p_website_id:id,p_hostname:hostname});outcome=!result.error&&result.data===true?"saved":"verifydb";
     if(result.error)console.error("Subdomain verification database failure",result.error.code,result.error.message);
    }else{outcome="probe";console.warn("Subdomain probe unexpected response",response.status,response.headers.get("x-yotion-host"));}
   }catch(error){outcome="network";console.warn("Subdomain probe request failed",error instanceof Error?error.message:"unknown");}
  }
  return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing?result="+outcome,request.url),303);
 }
 if(form.get("action")==="publish-internal"){
  const website=await getWebsite(id);
  let ok=false;
  if(form.has("reviewed")&&website&&publicationContentIssues(website.config).length===0){
   const result=await db().rpc("yotion_admin_publish_internal_launch",{p_website_id:id,p_expected_config:website.config});ok=!result.error&&result.data===true;
  }
  return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing?result="+(ok?"saved":"failed"),request.url),303);
 }
 if(form.get("action")!=="unpublish")return new NextResponse("Publication is not yet enabled",{status:409});
 const {data,error}=await db().rpc("yotion_admin_unpublish_website",{p_website_id:id});
 return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing?result="+(!error&&data===true?"saved":"failed"),request.url),303);
}
