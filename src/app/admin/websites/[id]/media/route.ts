import {prepareWebsiteLogo} from "../../../../../lib/yotion-logo-preparation";
import {importOrderMedia} from "../../../../../lib/yotion-order-media-import";
import {canUseMediaAI,requireMediaAI} from "../../../../../lib/yotion-order-media-permission";
import {heroCompositionDialog,heroCompositionScript,heroCompositionStyles} from "../../../../../lib/yotion-admin-hero-composition-ui";
import {createWebsiteHero,listHeroCompositions} from "../../../../../lib/yotion-website-hero-composition";
import {listTemplateMediaDefaults} from "../../../../../lib/yotion-template-media-defaults";
import {imageManagement,imageDetailsDrawer,drawerScript,drawerStyles,drawerControlStyles} from "../../../../../lib/yotion-admin-image-drawer";
import {generateImageMetadata} from "../../../../../lib/yotion-image-metadata-generation";
import {enhancementActions,enhancementModal,enhancementScript,enhancementStyles} from "../../../../../lib/yotion-admin-enhancement-ui";
import {cropDialog,cropDialogStyles,cropDialogScript} from "../../../../../lib/yotion-admin-crop-ui";
import {assessImagePlacement} from "../../../../../lib/yotion-image-placements";
import {mediaVisualStyles,mediaLibraryStyles,libraryTabs,mediaCard,placementRow,mediaCardStyles} from "../../../../../lib/yotion-admin-media-library-ui";
import {listSharedMedia,getSharedMedia} from "../../../../../lib/yotion-shared-media-repository";
import {sharedMediaId,isSharedSchoolMedia} from "../../../../../lib/yotion-shared-school-media";
import {mediaUploadDialog,mediaUploadScript,mediaUploadStyles} from "../../../../../lib/yotion-admin-media-ui";
import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../../../lib/yotion-admin-csrf";
import {getWebsite,saveWebsite} from "../../../../../lib/yotion-website-repository";
import {listMedia,getMedia,updateMedia,setMediaApproval,deleteMedia,retryMediaCleanup} from "../../../../../lib/yotion-media-repository";
import {db} from "../../../../../lib/yotion-db";
import {customerWorkspaceShell,websiteWorkspaceNavigation} from "../../../../../lib/yotion-admin-workspace";
import {isWebsiteConfig} from "../../../../../lib/yotion-website-config";
import {uploadWebsiteImage,cropWebsiteImage,enhanceWebsiteImage,MEDIA_BUCKET} from "../../../../../lib/yotion-media";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export const maxDuration=300;
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function site(id:string){return getWebsite(id);}
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await params;if(!uuid.test(id))return new NextResponse("Not found",{status:404});
 try{
 const website=await site(id);if(!website)return new NextResponse("Create a website draft before adding media.",{status:404});
 const client=db();
 const data=await listMedia(website.id);
 const compositions=await listHeroCompositions(website.id);
 const permissionEntries=await Promise.all(data.map(async m=>[m.id,await canUseMediaAI(website.id,m.id).catch(()=>false)] as const));
 const permissions=new Map(permissionEntries);
 const aiAllowed=(id:string)=>permissions.get(id)===true;
 const templateDefaults=await listTemplateMediaDefaults();
 const guideId=templateDefaults.find(d=>d.template_key==="driving-school"&&d.placement_key==="hero")?.shared_media_id;
 const guide=guideId?await getSharedMedia(guideId):null;
 const references=await Promise.all(data.map(async m=>{const {data:signed}=await client.storage.from(MEDIA_BUCKET).createSignedUrl(m.storage_path,300);return {id:m.id,label:m.original_filename,url:signed?.signedUrl||""};}));
 const heroWizard=heroCompositionDialog(references.filter(m=>m.url&&aiAllowed(m.id)),guide&&guide.publication_status==="approved"?{id:guide.id,label:guide.label,url:"/api/shared-media/"+guide.id}:null);
 const orderPhotos=await client.rpc("yotion_admin_website_order_media",{p_website_id:website.id});
 const pendingCount=Array.isArray(orderPhotos.data)?orderPhotos.data.filter(p=>!p.website_media_id).length:0;
 const customerIds=new Set(Array.isArray(orderPhotos.data)?orderPhotos.data.map(p=>p.website_media_id):[]);
 const origin=(item:typeof data[number])=>customerIds.has(item.id)?"Customer supplied":compositions.some(c=>c.media_id===item.id)?"AI composed":item.enhancement_spec?"AI enhanced":item.crop_spec?"Cropped":item.source_media_id?"Derived":"Uploaded";
 const imageTitle=(item:typeof data[number])=>{
   const crop=(item.crop_spec as {placement?:string}|null)?.placement;
   const role=crop==="IMG-001"?"Homepage photograph":crop==="IMG-002"?"Instructor portrait":null;
   if(role)return website.school_name+" · "+role;
   if(customerIds.has(item.id)){
     const label=item.original_filename.split(" — ")[0];
     const roles:Record<string,string>={Vehicle:"Tuition car photograph",Instructor:"Instructor portrait",Logo:"School logo"};
     if(roles[label])return website.school_name+" · "+roles[label];
   }
   return item.original_filename;
 };
 const q=(request.nextUrl.searchParams.get("q")||"").trim().slice(0,140),filter=request.nextUrl.searchParams.get("filter")||"all";
 const visible=data.filter(a=>(imageTitle(a)+" "+a.original_filename).toLowerCase().includes(q.toLowerCase())&&(filter==="uploaded"?["Uploaded","Customer supplied"].includes(origin(a)):filter==="derived"?!["Uploaded","Customer supplied"].includes(origin(a)):filter==="draft"?a.publication_status==="draft":filter==="approved"?a.publication_status==="approved":true));
 const filters='<form method="get" class="customer-media-filters"><label>Search images<input name="q" value="'+esc(q)+'"></label><label>Show<select name="filter">'+[["all","All images"],["uploaded","Uploaded"],["derived","Derived"],["draft","Draft"],["approved","Approved"]].map(([v,l])=>'<option value="'+v+'"'+(filter===v?' selected':'')+'>'+l+'</option>').join("")+'</select></label><button class="button">Apply</button></form>';
 const cards=await Promise.all(visible.map(async item=>{
 const {data:signed}=await client.storage.from(MEDIA_BUCKET).createSignedUrl(item.storage_path,300);
 const cfg=isWebsiteConfig(website.config)?website.config:null;
 const url="/api/website-media/"+item.id;
 const uses=[cfg?.hero.imageUrl===url?"Hero":null,cfg?.instructor.photoUrl===url?"Instructor":null,cfg?.branding.logoUrl===url?"Logo":null].filter(Boolean);
 const approved=item.publication_status==="approved";
 const action=(value:string,label:string,extra="")=>'<button type="submit" name="action" value="'+value+'" '+extra+'>'+label+'</button>';
 const suitability=(placement:"hero"|"instructor")=>{const result=assessImagePlacement(placement,item.width,item.height);return !approved?'<span class="library-unassigned">Approval required</span>':result==="suitable"?action("assign-"+placement,"Assign"):'<span class="library-unassigned">'+(result==="requires-crop"?"Requires cropping":"Resolution too low")+'</span>';};
 const placements=cfg?'<form method="post"><input type="hidden" name="media_id" value="'+esc(item.id)+'">'+placementRow("Hero photograph",cfg.hero.imageUrl===url,suitability("hero"))+placementRow("Instructor portrait",cfg.instructor.photoUrl===url,suitability("instructor"))+placementRow("School logo",cfg.branding.logoUrl===url,approved?action("assign-logo","Assign"):"")+'</form>':"";
 const removal='<section class="asset-removal"><h3>Image removal</h3><form method="post"><input type="hidden" name="media_id" value="'+esc(item.id)+'">'+(uses.length?action("unassign","Remove assignments"):approved?action("archive","Return to draft"):(data.some(x=>x.source_media_id===item.id)||compositions.some(x=>x.instructor_media_id===item.id||x.vehicle_media_id===item.id))?'<p>Deletion blocked by derived images.</p>':action("delete","Delete permanently",'class="danger-button" onclick="return confirm(&quot;Permanently delete this unused draft image?&quot;)"'))+'</form></section>';
 const parent=data.find(x=>x.id===item.source_media_id),children=data.filter(x=>x.source_media_id===item.id);
 const composition=compositions.find(c=>c.media_id===item.id);
 const historicalGuide=composition?await getSharedMedia(composition.template_media_id):null;
 const referenceEntry=(role:string,ref:{label:string;url:string}|undefined)=>'<li>'+(ref?.url?'<img src="'+esc(ref.url)+'" alt="">':"")+'<div><strong>'+esc(role)+'</strong><span>'+esc(ref?.label||"Reference unavailable")+'</span></div></li>';
 const compositionHistory=composition?'<section class="asset-history"><h3>AI composition</h3><p>Generated '+esc(new Date(composition.created_at).toLocaleString("en-GB",{timeZone:"Europe/London"}))+'</p><ul>'+referenceEntry("Instructor",references.find(r=>r.id===composition.instructor_media_id))+referenceEntry("Tuition car",references.find(r=>r.id===composition.vehicle_media_id))+referenceEntry("Template hero",historicalGuide?{label:historicalGuide.label,url:historicalGuide.publication_status==="approved"?"/api/shared-media/"+historicalGuide.id:""}:undefined)+'</ul>'+(historicalGuide?.publication_status==="approved"&&aiAllowed(composition.instructor_media_id)&&aiAllowed(composition.vehicle_media_id)?'<form method="post" class="hero-regenerate"><input type="hidden" name="action" value="regenerate-hero"><input type="hidden" name="media_id" value="'+esc(item.id)+'"><label><input type="checkbox" name="permission" value="yes" required> Confirm permission to reuse these references.</label><button class="button" type="submit">✦ Regenerate hero image</button><p class="metadata-help">Creates a separate draft. Current website assignments remain unchanged.</p><p data-regenerate-progress role="status" hidden><span class="metadata-spinner"></span> Generating hero photograph…</p></form>':'<p>Regeneration unavailable: check reference permissions and template guide approval.</p>')+'</section>':"";
 const history=compositionHistory+'<section class="asset-history"><h3>Image history</h3><p>'+esc(origin(item))+'</p>'+(parent?'<p>Source: '+esc(parent.original_filename)+'</p>':'')+'<p>'+children.length+' direct derivatives</p>'+children.map(x=>'<p>'+esc(x.original_filename)+'</p>').join("")+'</section>';
 const logoTools='<section class="logo-preparation"><h3>Prepare website logo</h3><p class="metadata-help">Creates a separate draft. Review lettering, colours and proportions before approval.</p>'+([["standard","Trim and prepare logo"],...(aiAllowed(item.id)?[["remove-background","Remove background with AI"],["enhance-resolution","Enhance resolution with AI"]]:[])].map(([operation,label])=>'<form method="post" class="logo-prepare-form"><input type="hidden" name="action" value="prepare-logo"><input type="hidden" name="media_id" value="'+esc(item.id)+'"><input type="hidden" name="operation" value="'+operation+'">'+(operation==="standard"?"":'<label><input type="checkbox" name="permission" value="yes" required> Confirm permission and review of AI output.</label>')+'<button type="submit" class="button">'+label+'</button><p role="status" hidden data-logo-progress><span class="metadata-spinner"></span> Preparing logo… Please wait.</p></form>').join(""))+(aiAllowed(item.id)?"":'<p class="metadata-help">AI preparation is unavailable for this asset.</p>')+'</section>';
 const source=item.asset_purpose==="source";
 const preferred=/^instructor\b/i.test(item.original_filename)?"instructor":"hero";
 const preferredLabel=preferred==="hero"?"homepage photograph":"instructor portrait";
 const crop=(placement:"hero"|"instructor")=>signed?.signedUrl?cropDialog({id:item.id,url:signed.signedUrl,width:item.width,height:item.height,placement,submit:true,idField:"media_id"}):"";
 const primaryCrop=crop(preferred);
 const state=uses.length?"In use":approved?"Ready to assign":source?"Original upload":"Website draft";
 const next=uses.length?"Review placement":approved?"Choose website placement":source?"Prepare for website":item.alt_text.trim()?"Review and approve":"Add alternative text";
 const guidance=source?(assessImagePlacement(preferred,item.width,item.height)==="suitable"?"This original already fits the "+preferredLabel+". Keep the full frame when preparing the website copy.":"Prepare a website copy and check the framing for the "+preferredLabel+"."):"";
 const management=imageManagement({id:item.id,idField:"media_id",purpose:item.asset_purpose,status:item.publication_status,aiAllowed:aiAllowed(item.id),alt:item.alt_text,caption:item.caption,placement:"",tools:""});
 const extras=logoTools+(source?crop(preferred==="hero"?"instructor":"hero"):crop("hero")+crop("instructor"))+(signed?.signedUrl&&aiAllowed(item.id)?enhancementActions({...item,label:imageTitle(item),url:signed.signedUrl}):"");
 const details=(source?'<p>'+esc(guidance)+'</p>'+primaryCrop+'<p class="metadata-help">After preparation, review the copy, approve it and choose its website placement.</p>':approved?placements:management)
   +'<details><summary>More image tools</summary>'+extras+(source||approved?management:"")+'</details>';
 const card=mediaCard({url:signed?.signedUrl,title:imageTitle(item),source:origin(item)+(aiAllowed(item.id)?"":" · AI unavailable"),assignmentMarkers:uses.filter((value):value is string=>typeof value==="string").map(p=>"Assigned · "+p),alt:item.alt_text,caption:item.caption,status:state,metadata:item.width+" × "+item.height,compact:true,management:(source?'<p class="metadata-help">Prepare a website copy before approval.</p>':"")+'<button type="button" class="outline-button asset-open" data-asset-open="'+item.id+'">'+next+' ›</button>'});
 const drawer=imageDetailsDrawer({id:item.id,title:imageTitle(item),url:signed?.signedUrl,alt:item.alt_text,origin:origin(item),width:item.width,height:item.height,status:item.publication_status,management:details,history:'<details><summary>File and history</summary><p>File name: '+esc(item.original_filename)+'</p>'+history+'</details>',removal:'<details><summary>Removal options</summary>'+removal+'</details>'});
 return {card,drawer};
 }));
 const shared=(await listSharedMedia()).filter(a=>a.publication_status==="approved");
 const browsingShared=request.nextUrl.searchParams.get("folder")==="shared";
 const base="/admin/websites/"+id+"/media";
 const tabs=libraryTabs([{label:"Website media",href:base,active:!browsingShared,count:data.length},{label:"Shared media",href:base+"?folder=shared",active:browsingShared,count:shared.length}]);
 const cfg=isWebsiteConfig(website.config)?website.config:null;
 const sharedCards=shared.map(a=>({url:"/api/shared-media/"+a.id,label:a.label,alt:a.alt_text,caption:a.caption,description:"Approved shared asset",width:a.width,height:a.height})).map(a=>{
 const inherited=(placement:"hero"|"instructor")=>templateDefaults.some(d=>d.template_key==="driving-school"&&d.placement_key===placement&&"/api/shared-media/"+d.shared_media_id===a.url)&&assessImagePlacement(placement,a.width,a.height)==="suitable";
 const hero=!!cfg&&(cfg.hero.imageUrl?cfg.hero.imageUrl===a.url:inherited("hero"));
 const portrait=!!cfg&&(cfg.instructor.photoUrl?cfg.instructor.photoUrl===a.url:inherited("instructor"));
 const markers=[hero?(cfg?.hero.imageUrl?"Assigned · Hero":"Inherited · Hero"):null,portrait?(cfg?.instructor.photoUrl?"Assigned · Instructor":"Inherited · Instructor"):null].filter((v):v is string=>v!==null);
 const button=(placement:"hero"|"instructor")=>{const result=assessImagePlacement(placement,a.width,a.height);if(result!=="suitable")return '<span class="library-unassigned">'+(result==="requires-crop"?"Requires cropping":"Resolution too low")+'</span>';return '<button type="submit" name="action" value="assign-shared-'+placement+'">Assign</button>';}
 const placements=cfg?'<form method="post" action="'+base+'?folder=shared"><input type="hidden" name="shared_url" value="'+esc(a.url)+'">'+placementRow("Hero photograph",hero,button("hero"))+placementRow("Instructor portrait",portrait,button("instructor"))+'</form>':"";
 const resets=cfg?'<form method="post" action="'+base+'?folder=shared"><input type="hidden" name="shared_url" value="'+esc(a.url)+'"><div class="actions">'+(hero&&cfg.hero.imageUrl===a.url?'<button name="action" value="reset-shared-hero">Reset hero</button>':'')+(portrait&&cfg.instructor.photoUrl===a.url?'<button name="action" value="reset-shared-instructor">Reset portrait</button>':'')+'</div></form>':"";
 return mediaCard({url:a.url,title:a.label,source:a.description,assignmentMarkers:markers,alt:a.alt,caption:a.caption,status:"Approved",placements,management:resets});
 }).join("");
 const sharedNotice=request.nextUrl.searchParams.has("result")?'<p role="status">'+(request.nextUrl.searchParams.get("result")==="saved"?"Website image assignment saved.":"Unable to update image assignment.")+'</p>':"";
 const importNotice=pendingCount?'<section class="panel"><p>'+pendingCount+' customer photograph(s) awaiting import.</p><form method="post"><button class="button" name="action" value="import-order-media">Import customer photographs</button></form></section>':"";
 const websiteBody=importNotice+'<div class="media-toolbar"><div><h2>Media library</h2><p class="muted">Manage and browse imagery for this website.</p></div><div class="actions"><button type="button" class="outline-button" data-hero-create>✦ Create hero image with AI</button><button type="button" class="button" data-upload>+ Upload image</button></div></div><div class="media-count">'+visible.length+' images · Private until approved for use</div>'+(request.nextUrl.searchParams.has("result")?'<p role="status">'+(request.nextUrl.searchParams.get("result")==="logo-prepared"?"Prepared logo saved as a draft. Review before approval and assignment.":request.nextUrl.searchParams.get("result")==="logo-failed"?"Logo preparation failed. The source and website assignment are unchanged.":request.nextUrl.searchParams.get("result")==="imported"?"Customer photographs imported as private source assets.":request.nextUrl.searchParams.get("result")==="hero-created"?"Hero generated. Review and approve before assignment.":request.nextUrl.searchParams.get("result")==="hero-metadata-pending"?"Hero generated; metadata needs review or regeneration.":request.nextUrl.searchParams.get("result")==="metadata-generated"?"Image information generated. Review before approval.":request.nextUrl.searchParams.get("result")==="metadata-failed"?"Unable to generate image information. Existing information unchanged.":request.nextUrl.searchParams.get("result")==="enhanced"?"Enhanced photograph saved as a draft. Review and approve it before assignment.":request.nextUrl.searchParams.get("result")==="saved"?"Media saved.":request.nextUrl.searchParams.get("result")==="cleanup-complete"?"Cleanup batch completed.":request.nextUrl.searchParams.get("result")==="cleanup-pending"?"Image removed from catalogue; storage cleanup pending.":request.nextUrl.searchParams.get("result")==="in-use"?"Remove the image from website sections before archiving.":"Unable to save media. Check the file and try again.")+'</p>':'')+''+mediaUploadDialog(false)+filters+'<div class="library-grid">'+(cards.map(x=>x.card).join("")||'<section class="panel media-empty"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m3 17 5-5 4 4 4-6 5 7"/></svg><h2>No images yet</h2><p class="muted">Add your school logo, instructor portrait or website images.</p><button type="button" class="button" data-upload>Upload your first image</button></section>')+'</div><details class="panel media-maintenance"><summary>Storage maintenance</summary><p class="muted">Retry outstanding physical image deletions for this website.</p><form method="post"><button name="action" value="retry-cleanup">Retry pending cleanup</button></form></details>'+cards.map(x=>x.drawer).join("")+heroWizard+heroCompositionScript+'<script>document.querySelectorAll(".hero-regenerate").forEach(f=>f.addEventListener("submit",e=>{if(f.dataset.running){e.preventDefault();return}f.dataset.running="true";f.querySelector("button").disabled=true;f.querySelector("[data-regenerate-progress]").hidden=false;}));</script>'+'<style>.asset-drawer .logo-preparation{width:100%;border:1px solid #dce6dd;border-radius:9px;padding:12px;margin:12px 0}.logo-preparation form{margin:10px 0}.logo-preparation [data-logo-progress]{font-size:13px;color:#205d4e}</style><script>document.querySelectorAll(".logo-prepare-form").forEach(f=>f.addEventListener("submit",e=>{if(f.dataset.running){e.preventDefault();return;}f.dataset.running="true";f.querySelector("button").disabled=true;f.querySelector("[data-logo-progress]").hidden=false;}));</script>'+drawerScript+mediaUploadScript+cropDialogScript+enhancementModal+enhancementScript;
 const body=browsingShared?'<div class="library-heading"><div><h2>Media library</h2><p>Browse reusable Yotion imagery without leaving this website.</p></div><a class="library-manage-link" href="/admin/shared-media" target="_blank" rel="noopener">Manage shared media <span aria-hidden="true">↗</span></a></div>'+tabs+'<section class="library-surface">'+sharedNotice+'<div class="library-grid">'+sharedCards+'</div></section>':websiteBody.replace('<div class="media-count">',tabs+'<div class="library-surface"><div class="media-count">').replace('<details class="panel media-maintenance">','</div><details class="panel media-maintenance">');
 return new NextResponse(customerWorkspaceShell({id,school:website.school_name,active:"media",navigation:websiteWorkspaceNavigation(id,website.request_id,website.order_reference,website.order_test),status:website.status,body,styles:heroCompositionStyles+mediaVisualStyles+drawerStyles+drawerControlStyles+".customer-media-filters{display:flex;gap:12px;align-items:end;flex-wrap:wrap;margin:12px 0}.customer-media-filters label{font-size:12px}.customer-media-filters input,.customer-media-filters select{display:block;padding:8px;border:1px solid #dce6dd;border-radius:7px}.asset-drawer form label{display:block;margin:8px 0}.asset-drawer form input:not([type=hidden]){display:block;width:100%;padding:8px}.asset-drawer .actions{display:flex;gap:8px;flex-wrap:wrap}"+enhancementStyles+cropDialogStyles+mediaLibraryStyles+mediaUploadStyles+mediaCardStyles+".media-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin-top:16px;align-items:start}.media-card{background:white;border:1px solid var(--line);border-radius:14px;overflow:hidden}.media-card img,.media-placeholder{display:block;width:100%;height:180px;object-fit:contain;background:#f4f6f5}.media-placeholder{display:grid;place-items:center}.media-details{padding:14px}.media-title{display:flex;align-items:start;justify-content:space-between;gap:8px}.media-title strong{overflow-wrap:anywhere;font-size:13px}.media-status{font-size:11px;background:#edf0ee;padding:3px 8px;border-radius:999px;white-space:nowrap}.media-status.approved{background:#e4f1e8;color:#205d4e}.media-meta,.media-usage{font-size:12px;margin:6px 0}.media-usage{color:var(--muted)}.media-card details{border-top:1px solid var(--line);margin-top:12px;padding-top:10px}.media-card summary,.media-maintenance summary{cursor:pointer;font-weight:600;color:var(--brand)}.media-upload form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 16px;align-items:end}.media-upload form>p{align-self:center}.media-upload form>button{justify-self:start}.media-grid form label,.media-upload label{display:block;margin:6px 0;font-size:12px}.media-grid form input:not([type=hidden]),.media-upload input{display:block;width:100%;padding:9px;border:1px solid var(--line);border-radius:7px;margin-top:4px}.media-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.media-actions button,.media-upload button,.media-maintenance button{background:white;color:var(--brand);border:1px solid var(--line);border-radius:7px;padding:8px 10px;cursor:pointer;font-size:12px}.media-upload button,.media-actions button[value=approve]{background:var(--brand);color:white}.media-actions .danger{color:#a52d2d}.media-maintenance{margin-top:16px}.media-empty{grid-column:1/-1}@media(max-width:650px){.media-upload form{grid-template-columns:1fr}}.media-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.media-toolbar h2,.media-toolbar p{margin:0}.media-toolbar h2{font-size:20px}.media-toolbar button,.media-empty button{border:0;cursor:pointer}.media-count{font-size:12px;color:var(--muted)}.media-empty{min-height:280px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px}.media-empty svg{color:#82978c}.media-empty h2,.media-empty p{margin:0}.media-upload{width:min(480px,calc(100% - 32px));border:1px solid var(--line);border-radius:16px;padding:20px;color:var(--ink);box-shadow:0 16px 60px #172e2b33}.media-upload::backdrop{background:#172e2b66}.upload-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.upload-heading h2{margin:0;font-size:18px}.media-upload form{grid-template-columns:1fr}.media-upload .upload-zone{display:grid;justify-items:center;gap:8px;border:1px dashed #a9bbb1;border-radius:12px;background:#f7f9f8;padding:20px;color:var(--brand)}.upload-zone span{font-size:12px;color:var(--muted)}.media-upload .upload-zone input{background:white}.media-upload button[data-close-upload]{background:white;color:var(--ink);font-size:20px}"}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"}});
 }catch(e){console.error("Media library unavailable",e);return new NextResponse("Media library temporarily unavailable",{status:503})}
}
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await params;if(!uuid.test(id))return new NextResponse("Not found",{status:404});
 const back=(result:string,asset?:string)=>{const url=new URL("/admin/websites/"+id+"/media",request.url);url.searchParams.set("result",result);if(asset)url.searchParams.set("asset",asset);if(request.nextUrl.searchParams.get("folder")==="shared")url.searchParams.set("folder","shared");return NextResponse.redirect(url,303)};
 try{
 const website=await site(id);if(!website)return new NextResponse("Not found",{status:404});
 const form=await request.formData(),action=form.get("action"),alt=String(form.get("alt")||"").slice(0,250),caption=String(form.get("caption")||"").slice(0,500);
 if(action==="import-order-media"){await importOrderMedia(website.id);return back("imported");}
 if(action==="regenerate-hero"){const mediaId=String(form.get("media_id")||"");if(form.get("permission")!=="yes"||!uuid.test(mediaId))return back("failed");const previous=(await listHeroCompositions(website.id)).find(c=>c.media_id===mediaId);if(!previous)return back("failed");const result=await createWebsiteHero(website.id,previous.instructor_media_id,previous.vehicle_media_id,previous.template_media_id,mediaId);return back(result.metadataGenerated?"hero-created":"hero-metadata-pending",result.id);}
 if(action==="compose-hero"){const instructor=String(form.get("instructor_id")||""),vehicle=String(form.get("vehicle_id")||""),guide=String(form.get("guide_id")||"");if(form.get("permission")!=="yes"||![instructor,vehicle,guide].every(v=>uuid.test(v)))return back("failed");const result=await createWebsiteHero(website.id,instructor,vehicle,guide);return back(result.metadataGenerated?"hero-created":"hero-metadata-pending",result.id);}
 if(action==="generate-metadata"){const mediaId=String(form.get("media_id")||"");if(!uuid.test(mediaId))return back("failed");const media=await getMedia(mediaId);if(!media||media.website_id!==website.id||!media.storage_path.startsWith("websites/"+website.id+"/"))return back("failed");try{await requireMediaAI(website.id,mediaId);const {data,error}=await db().storage.from(MEDIA_BUCKET).download(media.storage_path);if(error||!data||data.size!==media.file_size)throw Error("Image unavailable");const metadata=await generateImageMetadata(Buffer.from(await data.arrayBuffer()),media.width===media.height?"instructor":media.width*2===media.height*3?"hero":"general",false);if(!await updateMedia(website.id,mediaId,metadata.altText,metadata.caption))throw Error("Metadata save failed");return back("metadata-generated",mediaId);}catch(e){console.error("Customer metadata generation failed",e);return back("metadata-failed",mediaId);}}
 if(action==="assign-shared-hero"||action==="assign-shared-instructor"||action==="reset-shared-hero"||action==="reset-shared-instructor"){
 if(!isWebsiteConfig(website.config))return back("failed");
 const url=String(form.get("shared_url")||""),assetId=sharedMediaId(url);
 if(assetId){const asset=await getSharedMedia(assetId);if(asset?.publication_status!=="approved")return back("failed");if(action.startsWith("assign-")&&assessImagePlacement(action==="assign-shared-hero"?"hero":"instructor",asset.width,asset.height)!=="suitable")return back("failed");}
 else if(!isSharedSchoolMedia(url)||action.startsWith("assign-"))return back("failed");
 const config=structuredClone(website.config);
 if(action==="assign-shared-hero"){config.hero.imageUrl=url;delete config.hero.imageAlt;delete config.hero.imageCaption;}
 else if(action==="assign-shared-instructor"){config.instructor.photoUrl=url;delete config.instructor.photoAlt;delete config.instructor.photoCaption;}
 else if(action==="reset-shared-hero"&&config.hero.imageUrl===url){delete config.hero.imageUrl;delete config.hero.imageAlt;delete config.hero.imageCaption;}
 else if(action==="reset-shared-instructor"&&config.instructor.photoUrl===url){delete config.instructor.photoUrl;delete config.instructor.photoAlt;delete config.instructor.photoCaption;}
 else return back("failed");
 return back(await saveWebsite(id,config)?"saved":"failed");
 }
 if(action==="retry-cleanup"){const result=await retryMediaCleanup(website.id);return back(result.pending?"cleanup-pending":"cleanup-complete");}
 else if(action==="upload"){const file=form.get("image");if(!(file instanceof File))return back("failed");await uploadWebsiteImage(website.id,file,alt,caption);}
 else if(action==="prepare-logo"){const mediaId=String(form.get("media_id")||""),operation=form.get("operation");if(!uuid.test(mediaId)||(operation!=="standard"&&operation!=="remove-background"&&operation!=="enhance-resolution"))return back("failed");if(operation!=="standard"&&form.get("permission")!=="yes")return back("failed",mediaId);try{const prepared=await prepareWebsiteLogo(website.id,mediaId,operation);return back("logo-prepared",prepared);}catch(e){console.error("Logo preparation failed",e);return back("logo-failed",mediaId);}}
 else if(action==="enhance"){const mediaId=String(form.get("id")||""),placement=form.get("placement");if(!uuid.test(mediaId)||(placement!=="hero"&&placement!=="instructor"))return back("failed");if(!process.env.OPENAI_API_KEY)return back("enhance-config");await enhanceWebsiteImage(website.id,mediaId,placement);return back("enhanced");}
 else if(action==="crop"){const mediaId=String(form.get("media_id")||""),placement=form.get("placement");if(!uuid.test(mediaId)||(placement!=="hero"&&placement!=="instructor"))return back("failed");const copy=await cropWebsiteImage(website.id,mediaId,placement,JSON.parse(String(form.get("crop")||"")));return back("saved",copy);}
 else if(action==="update"){const mediaId=String(form.get("media_id")||"");if(!uuid.test(mediaId))return back("failed");if(!await updateMedia(website.id,mediaId,alt,caption))return back("failed",mediaId);return back("saved",mediaId);}
 else if(action==="approve"||action==="assign-hero"||action==="assign-instructor"||action==="assign-logo"||action==="unassign"||action==="archive"||action==="delete"){
 const mediaId=String(form.get("media_id")||"");if(!uuid.test(mediaId))return back("failed");
 const media=await getMedia(mediaId);
 if(!media||media.website_id!==website.id)return back("failed");
 if(action==="delete"){
 const result=await deleteMedia(website.id,mediaId);
 if(result==="rejected")return back("in-use");
 if(result==="cleanup-pending")return back("cleanup-pending");
 }else if(action==="archive"||action==="unassign"){
 if(!isWebsiteConfig(website.config))return back("failed");
 const config=structuredClone(website.config),url="/api/website-media/"+mediaId;
 const used=JSON.stringify(config).includes(url);
 if(action==="archive"){
 if(used)return back("in-use");
 if(!await setMediaApproval(website.id,mediaId,false))return back("in-use");
 }else{
 if(config.hero.imageUrl===url)delete config.hero.imageUrl;
 if(config.instructor.photoUrl===url)delete config.instructor.photoUrl;
 if(config.branding.logoUrl===url)delete config.branding.logoUrl;
 const saved=await saveWebsite(id,config);
 if(!saved)throw Error("Image unassignment failed");
 }
 }else if(action==="approve"){
 if(!media.alt_text.trim()||!await setMediaApproval(website.id,mediaId,true))return back("failed",mediaId);return back("saved",mediaId);
 }else{
 if(media.publication_status!=="approved"||!isWebsiteConfig(website.config))return back("failed");
 const config=structuredClone(website.config);
 const url="/api/website-media/"+mediaId;
 if(action==="assign-hero"){if(assessImagePlacement("hero",media.width,media.height)!=="suitable")return back("failed");config.hero.imageUrl=url;}
 if(action==="assign-instructor"){if(assessImagePlacement("instructor",media.width,media.height)!=="suitable")return back("failed");config.instructor.photoUrl=url;}
 if(action==="assign-logo")config.branding.logoUrl=url;
 const saved=await saveWebsite(id,config);
 if(!saved)throw Error("Image assignment failed");
 }
 }
 else return back("failed");
 return back("saved");
 }catch(e){console.error("Media operation failed",e);return back("failed")}
}
