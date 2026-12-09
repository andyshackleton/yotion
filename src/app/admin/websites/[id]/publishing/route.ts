import {readDomainHandoffs,domainHandoffStatus} from "../../../../../lib/yotion-domain-handoff";
import {deliverWebsiteLaunchEmail,getWebsiteLaunchEmail} from "../../../../../lib/yotion-website-launch-email";
import {adminIcon} from "../../../../../lib/yotion-admin-icons";
import {validCustomHostname,connectCustomDomain,customDomainConfiguration,verifyCustomHosting} from "../../../../../lib/yotion-custom-domain";
import {publicationContentIssues} from "../../../../../lib/yotion-publication-readiness";
import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../../../lib/yotion-admin-csrf";
import {getWebsite} from "../../../../../lib/yotion-website-repository";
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
  const alternate=d.hostname.startsWith("www.")?d.hostname.slice(4):"www."+d.hostname;
  const canActivate=website.status==="published"&&!d.is_primary&&d.verification_status==="verified"&&
    domains.some(domain=>domain.hostname===alternate&&domain.domain_type==="custom"&&domain.verification_status==="verified");
  return '<details '+(d.verification_status==='verified'?'':'open')+'><summary>'+esc(d.hostname)+' — '+esc(d.verification_status)+'</summary><p>DNS records supplied by hosting provider:</p><pre style="white-space:pre-wrap">'+esc(instructions)+'</pre><form method="post"><input type="hidden" name="hostname" value="'+esc(d.hostname)+'"><button class="outline-button" name="action" value="connect-custom">Retry connection</button> <button class="outline-button" name="action" value="verify-custom">Verify connection</button>'+ (canActivate?' <button class="button" name="action" value="activate-custom">Make primary</button>':'')+'</form></details>';
 }));
 const config=isWebsiteConfig(website.config)?website.config:null;
 const contentIssues=publicationContentIssues(website.config);
 const internal=await db().rpc("yotion_internal_launch_account",{p_website_id:id});
 const internalAccount=!internal.error&&internal.data===true;
 const paid=await db().rpc("yotion_live_paid_eligibility",{p_website_id:id});
 const paidEligible=!paid.error&&paid.data===true;
 const canPublish=(internalAccount||paidEligible)&&contentIssues.length===0&&domains.some(d=>d.is_primary&&d.verification_status==="verified");
 const checks=[[internalAccount?"Internal launch account authorised":"Live paid subscription order confirmed",internalAccount||paidEligible],["Content safeguards satisfied",contentIssues.length===0],["Website configuration saved",!!config],["Contact email configured",!!config?.contact.email?.includes("@")],["Primary domain verified",domains.some(d=>d.is_primary&&d.verification_status==="verified")]] as const;
 let launchEmailStatus="";
 if(website.status==="published"){
  try{
   const launchEmail=await getWebsiteLaunchEmail(id);
   if(launchEmail)launchEmailStatus=launchEmail.sent_at
    ? '<p>Customer launch email sent.</p>'
    : '<p>The customer launch email is pending.</p><form method="post"><button class="outline-button" name="action" value="retry-launch-email">Retry launch email</button></form>';
  }catch{
   launchEmailStatus='<p>Customer launch email status unavailable. Reload this page to check again.</p>';
  }
 }
 const handoffs=website.order_reference
  ? await readDomainHandoffs(null,[website.order_reference]).catch(()=>null)
  : [];
 const handoff=handoffs?.[0];
 const customDomains=domains.filter(domain=>domain.domain_type==="custom");
 const preferredDomain=handoff?.live_hostname || handoff?.hostname ||
  (customDomains.find(domain=>domain.is_primary) ?? customDomains[0])?.hostname;
 const mainDomain=preferredDomain?.replace(/^www\./,"");
 const requiredAddresses=mainDomain ? [mainDomain,"www."+mainDomain].map((hostname,index)=>({
  hostname,label:index===0?"Main address":"www address",
  domain:customDomains.find(domain=>domain.hostname===hostname),
 })) : [];
 const missingAddress=requiredAddresses.find(address=>!address.domain);
 const unverifiedAddress=requiredAddresses.find(address=>address.domain?.verification_status!=="verified");
 const domainNextAction=missingAddress ? "Use Connect both addresses in step 3 to set up the main and www addresses."
  : unverifiedAddress ? "Add the DNS records and verify both customer addresses in step 3."
  : "Choose the agreed primary address in step 3, then check the redirects.";
 const requiredAddressPanel=requiredAddresses.length ? `<ul class="required-addresses" aria-label="Required customer addresses">
  ${requiredAddresses.map(({hostname,label,domain})=>`<li>
    <div><small>${label}</small><strong>${esc(hostname)}</strong></div>
    ${domain ? `<span class="domain-state ${domain.verification_status==="verified"?"is-complete":""}">${esc(domain.verification_status==="verified"?"Verified":"Awaiting verification")}</span>`
    : `<form method="post"><input type="hidden" name="hostname" value="${esc(hostname)}">
        <button class="outline-button" name="action" value="connect-custom" aria-label="Connect ${esc(hostname)}">Connect ${label==="www address"?"www address":"main address"}</button>
      </form>`}
  </li>`).join("")}
 </ul>` : "";
 const domainHandoff=handoff
  ? `<section class="panel" id="domain-handoff"><h2>Customer domain handoff</h2>
      ${handoff.review_hostname ? `<p>Published to the Yotion address for review · ${esc(handoff.review_hostname)}</p>` : ""}
      <p><strong>${domainHandoffStatus(handoff)}</strong>${handoff.live_hostname ? ` · ${esc(handoff.live_hostname)}` : ""}</p>
      ${handoff.hostname ? `<p>${esc(handoff.hostname)} · ${esc(handoff.dns_provider)}</p>` : ""}
      ${handoff.invited_at && !handoff.live_hostname ? "<p>Match the invitation in hello@yotion.co.uk to this domain and confirm DNS access. Connect the main address and www below, apply the hosting records in the customer’s DNS account, then verify both connections and redirects.</p>" : ""}
    </section>`
  : handoffs ? "" : '<p role="status">Customer domain handoff is unavailable. Reload to try again.</p>';
 const base="/admin/websites/"+id;
 const result=request.nextUrl.searchParams.get("result");
 const notice=result?'<p role="status">'+(({saved:"Publication or domain status updated.","launch-email-sent":"The website is live and the customer launch email was sent.","launch-email-pending":"The website is live. The customer launch email could not be confirmed.",invalid:"Enter a valid, non-reserved subdomain.",ineligible:"A linked paid or test order is required.",unavailable:"Subdomain unavailable or this website already has an approved address.",database:"Domain database operation failed. Please retry.",https:"HTTPS verification failed. Check hosting connectivity and retry.",probe:"HTTPS endpoint returned an unexpected response.",verifydb:"HTTPS succeeded but saving verification failed.",network:"Server could not reach the HTTPS endpoint.","custom-pair-connected":"Both addresses are connected to Yotion hosting. Apply the DNS records and verify each address.","custom-www-retry":"The main address is connected to Yotion hosting. Retry the www address below.","custom-main-retry":"The www address is connected to Yotion hosting. Retry the main address below.","custom-pair-retry":"The main and www addresses could not be connected. Check their status and retry.","custominvalid":"Enter a valid customer-owned hostname.",activate:"Verify both the main and www addresses before making a custom domain primary.",hosting:"Hosting connection is not ready. Review DNS instructions and retry."} as Record<string,string>)[result]||"Publication action rejected or unavailable.")+'</p>':"";
 const body='<h2 style="margin:0 0 4px;font-size:20px">Publishing</h2><p class="muted">Review the website, connect its addresses and approve publication.</p>'+(request.nextUrl.searchParams.has("connection")?"":notice)+'<section class="panel next-work publish-next"><h2>'+adminIcon('attention')+' Next action</h2><p>'+esc(website.status==='published'?((handoff?.live_hostname||(!unverifiedAddress&&requiredAddresses.some(address=>address.domain?.is_primary)))?'Website is live on the customer’s domain. Check the redirects and test enquiry delivery.':requiredAddresses.length?domainNextAction:'The review address is live. Connect the customer’s main and www addresses once you have their domain details.'):!domains.some(d=>d.is_primary&&d.verification_status==='verified')?'Connect and verify the primary domain.':contentIssues.length?'Resolve the website readiness issues below.':canPublish?'Preview the website, then confirm the final review in step 4.':'Publication eligibility is not yet satisfied.')+'</p></section><div class="publication-grid">'+domainHandoff+'<section class="panel"><h2>1. Review website readiness</h2>'+checks.map(([label,done])=>'<div class="publish-check '+(done?'is-complete':'')+'">'+adminIcon(done?'check':'circle')+'<span>'+esc(label)+'</span></div>').join("")+contentIssues.map(issue=>'<p role="status">• '+esc(issue)+'</p>').join("")+'<p class="muted">'+(internalAccount?"Internal launch acceptance account — no live payment required.":"Publication requires a linked live paid subscription order and administrator content approval.")+'</p><a class="button" href="'+base+'/preview" target="_blank" rel="noopener noreferrer">Preview website</a></section><section class="panel"><h2>2. Confirm website addresses</h2>'+ (domains.length?'<dl class="domain-list">'+domains.map(d=>'<dt>'+adminIcon('globe')+'<span>'+esc(d.hostname)+'<small>'+ (d.is_primary?'Primary domain':'Alternative address')+'</small></span></dt><dd><span class="domain-state '+(d.verification_status==='verified'?'is-complete':'')+'">'+adminIcon(d.verification_status==='verified'?'check':'clock')+esc(d.verification_status)+'</span></dd>').join("")+'</dl>':'<p>No domains associated.</p>')+(domains.some(d=>d.domain_type==='yotion_subdomain')?'':'<form method="post"><label for="subdomain">Approve Yotion subdomain</label><p><input id="subdomain" name="subdomain" required maxlength="63" pattern="[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?" placeholder="school-name">.yotion.co.uk</p><button class="button" name="action" value="reserve-subdomain">Approve subdomain</button></form><p class="muted">Approval reserves the address without publishing the website. HTTPS verification is required before publication.</p>')+domains.filter(d=>d.domain_type==="yotion_subdomain").map(d=>'<form method="post"><input type="hidden" name="hostname" value="'+esc(d.hostname)+'"><button class="outline-button" name="action" value="verify-subdomain">Verify HTTPS</button></form>').join("")+'</section><section class="panel" id="customer-addresses"><h2>3. Connect the customer’s main and www addresses</h2><p>Enter the purchased domain once to connect both addresses to Yotion hosting. Apply the DNS records and verify each address before choosing the primary one.</p>'+(request.nextUrl.searchParams.has("connection")?notice:"")+requiredAddressPanel+'<form method="post"><input aria-label="Customer-owned domain" name="hostname" required placeholder="example.co.uk" maxlength="253" value="'+esc(handoff?.hostname)+'"><button class="button" name="action" value="connect-custom-pair">Connect both addresses</button></form>'+customPanels.join("")+'</section><section class="panel"><h2>4. Approve publication</h2><p>Stored website status: '+esc(website.status)+'</p><form method="post">'+(website.status==="published"?'<button class="button" name="action" value="unpublish" onclick="return confirm(&quot;Unpublish this website?&quot;)">Unpublish website</button>':canPublish?'<label class="publish-review"><input type="checkbox" name="reviewed" required> I have reviewed the website content, photographs and contact details and approve public publication.</label><p><button class="button" name="action" value="publish-reviewed">Publish website</button></p>':'<button class="button" disabled title="Publication readiness checks must be completed">Publish website</button>')+'</form>'+launchEmailStatus+'</section></div>';
 return new NextResponse(customerWorkspaceShell({id,school:website.school_name,active:"publishing",status:website.status,navigation:websiteWorkspaceNavigation(id,website.request_id,website.order_reference,website.order_test),body,styles:`
.admin-content .publication-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start;max-width:1000px}
.admin-content .publish-next{max-width:1000px;border-left:3px solid var(--yotion-green)}
.admin-content .publish-next h2{display:flex;align-items:center;gap:8px;font-size:16px}
.publish-next p{margin:0}
.publication-grid .panel{min-width:0}
.publication-grid .panel>h2{padding-bottom:12px;border-bottom:1px solid var(--yotion-line)}
.publish-check{display:flex;align-items:center;gap:9px;padding:7px 0;color:var(--yotion-muted)}
.publish-check svg,.domain-state svg,.domain-list dt svg{flex:none}
.publish-check.is-complete{color:var(--yotion-ink)}.publish-check.is-complete svg,.domain-state.is-complete{color:var(--yotion-green)}
.domain-list{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0;margin:0 0 14px}
.domain-list dt,.domain-list dd{padding:12px 0;border-bottom:1px solid var(--yotion-line);margin:0;min-width:0}
.domain-list dt{display:flex;align-items:center;gap:10px;overflow-wrap:anywhere;font-weight:500}
.domain-list dt small{display:block;font-weight:400;color:var(--yotion-muted);font-size:12px}
.domain-list dd{display:flex;align-items:center;justify-content:flex-end;padding-left:12px}
.domain-state{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;text-transform:capitalize;color:var(--yotion-muted)}
.publication-grid details{margin:12px 0;padding:12px;border:1px solid var(--yotion-line);border-radius:8px}
.publication-grid summary{cursor:pointer;overflow-wrap:anywhere;font-weight:500}
.publication-grid pre{overflow-wrap:anywhere;background:var(--yotion-paper);padding:12px;border-radius:8px;font-size:12px}
.publication-grid input:not([type=checkbox]):not([type=hidden]){max-width:100%;min-height:38px;padding:8px 10px;margin-right:8px}
.publication-grid :is(.button,.outline-button){cursor:pointer;padding:8px 14px;display:inline-flex;align-items:center;gap:6px}
.publication-grid button:disabled{opacity:.5;cursor:not-allowed}
.publish-review{display:flex;align-items:flex-start;gap:10px;padding:12px;background:var(--yotion-paper);border-radius:8px}
.publish-review input{flex:none;margin-top:4px;accent-color:var(--yotion-green)}
 .required-addresses{list-style:none;padding:0;margin:12px 0;display:grid;gap:8px}
 .required-addresses li{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 14px;padding:10px 12px;border:1px solid var(--yotion-line,#dfe7da);border-radius:8px}
 .required-addresses strong,.required-addresses small{display:block;overflow-wrap:anywhere}
 .required-addresses form{margin:0}
@media(max-width:520px){.domain-list{grid-template-columns:minmax(0,1fr)}.domain-list dt{border:0;padding-bottom:0}.domain-list dd{justify-content:flex-start;padding-left:28px;padding-top:4px}.publication-grid form button{margin-top:6px}}
`}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Frame-Options":"DENY"}});
}
async function connectCustomerAddress(websiteId:string,hostname:string){
 const reserved=await db().rpc("yotion_admin_reserve_custom_domain",{p_website_id:websiteId,p_hostname:hostname});
 if(reserved.error)return "database";
 if(reserved.data!==true)return "unavailable";
 try{
  await connectCustomDomain(hostname);
  return "saved";
 }catch{
  return "hosting";
 }
}

export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await params;if(!uuid.test(id))return new NextResponse("Not found",{status:404});
 const form=await request.formData();
 if(form.get("action")==="activate-custom"){
  const hostname=String(form.get("hostname")||"");
  const {data,error}=await db().rpc("yotion_activate_custom_domain",{p_website_id:id,p_hostname:hostname});
  return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing?result="+(error?"database":data===true?"saved":"activate"),request.url),303);
 }
 const action=form.get("action");
 if(action==="connect-custom-pair"||action==="connect-custom"){
  const hostname=String(form.get("hostname")||"").trim().toLowerCase();
  let outcome="custominvalid";
  if(action==="connect-custom-pair"){
   const main=hostname.replace(/^www\./,"");
   const www="www."+main;
   if(validCustomHostname(main)&&validCustomHostname(www)){
    const [mainResult,wwwResult]=await Promise.all([
     connectCustomerAddress(id,main),connectCustomerAddress(id,www),
    ]);
    outcome=mainResult==="saved"
     ? wwwResult==="saved"?"custom-pair-connected":"custom-www-retry"
     : wwwResult==="saved"?"custom-main-retry":mainResult===wwwResult?mainResult:"custom-pair-retry";
   }
  }else if(validCustomHostname(hostname)){
   outcome=await connectCustomerAddress(id,hostname);
  }
  return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing?result="+outcome+"&connection=1#customer-addresses",request.url),303);
 }
 if(action==="verify-custom"){
  const hostname=String(form.get("hostname")||"").trim().toLowerCase();
  let outcome="custominvalid";
  if(validCustomHostname(hostname)){
   const reserved=await db().rpc("yotion_admin_reserve_custom_domain",{p_website_id:id,p_hostname:hostname});
   outcome=reserved.error?"database":reserved.data!==true?"unavailable":"hosting";
   if(reserved.data===true&&!reserved.error){try{
    if(await verifyCustomHosting(hostname)){const verified=await db().rpc("yotion_admin_verify_custom_domain",{p_website_id:id,p_hostname:hostname});outcome=!verified.error&&verified.data===true?"saved":"verifydb";}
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
 if(form.get("action")==="retry-launch-email"){
  const outcome=await deliverWebsiteLaunchEmail(id);
  return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing?result="+outcome,request.url),303);
 }
 if(form.get("action")==="publish-reviewed"){
  const website=await getWebsite(id);
  let ok=false;
  if(form.has("reviewed")&&website&&publicationContentIssues(website.config).length===0){
   const result=await db().rpc("yotion_publish_with_launch_email",{p_website_id:id,p_expected_config:website.config});ok=!result.error&&result.data===true;
  }
  const outcome=ok?await deliverWebsiteLaunchEmail(id):"failed";
  return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing?result="+outcome,request.url),303);
 }
 if(form.get("action")!=="unpublish")return new NextResponse("Publication is not yet enabled",{status:409});
 const {data,error}=await db().rpc("yotion_admin_unpublish_website",{p_website_id:id});
 return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing?result="+(!error&&data===true?"saved":"failed"),request.url),303);
}
