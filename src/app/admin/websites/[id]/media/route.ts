import {enhancementActions,enhancementModal,enhancementScript,enhancementStyles} from "../../../../../lib/yotion-admin-enhancement-ui";
import {cropDialog,cropDialogStyles,cropDialogScript} from "../../../../../lib/yotion-admin-crop-ui";
import {assessImagePlacement} from "../../../../../lib/yotion-image-placements";
import {mediaVisualStyles,mediaLibraryStyles,libraryTabs,mediaCard,placementRow,mediaCardStyles} from "../../../../../lib/yotion-admin-media-library-ui";
import {listSharedMedia,getSharedMedia} from "../../../../../lib/yotion-shared-media-repository";
import {sharedSchoolMediaOptions,sharedMediaId,isSharedSchoolMedia,sharedDrivingSchoolImages} from "../../../../../lib/yotion-shared-school-media";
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
export const maxDuration=240;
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
 const origin=(item:typeof data[number])=>item.enhancement_spec?"AI enhanced":item.crop_spec?"Cropped":item.source_media_id?"Derived":"Uploaded";
 const q=(request.nextUrl.searchParams.get("q")||"").trim().slice(0,140),filter=request.nextUrl.searchParams.get("filter")||"all";
 const visible=data.filter(a=>a.original_filename.toLowerCase().includes(q.toLowerCase())&&(filter==="uploaded"?origin(a)==="Uploaded":filter==="derived"?origin(a)!=="Uploaded":filter==="draft"?a.publication_status==="draft":filter==="approved"?a.publication_status==="approved":true));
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
 const management='<details><summary>Manage image</summary><form method="post"><input type="hidden" name="media_id" value="'+esc(item.id)+'"><label>Alternative text<input name="alt" maxlength="250" value="'+esc(item.alt_text)+'"></label><label>Caption<input name="caption" maxlength="500" value="'+esc(item.caption)+'"></label><div class="actions">'+action("update","Save details")+(!approved&&item.asset_purpose!=="source"?action("approve","Approve image"):"")+(uses.length?action("unassign","Remove assignments"):approved?action("archive","Archive unused image"):action("delete","Delete permanently",'class="danger" onclick="return confirm(&quot;Permanently delete this unused draft image?&quot;)"'))+'</div></form></details>';
 const parent=data.find(x=>x.id===item.source_media_id),children=data.filter(x=>x.source_media_id===item.id);
 const history='<section><h3>Image history</h3><p>'+esc(origin(item))+'</p>'+(parent?'<p>Source: '+esc(parent.original_filename)+'</p>':'')+'<p>'+children.length+' direct derivatives</p>'+children.map(x=>'<p>'+esc(x.original_filename)+'</p>').join("")+'</section>';
 const details=management+((signed?.signedUrl?cropDialog({id:item.id,url:signed.signedUrl,width:item.width,height:item.height,placement:"hero",submit:true,idField:"media_id"})+cropDialog({id:item.id,url:signed.signedUrl,width:item.width,height:item.height,placement:"instructor",submit:true,idField:"media_id"})+enhancementActions({...item,label:item.original_filename,url:signed.signedUrl}):""));
 const card=mediaCard({url:signed?.signedUrl,title:item.original_filename,source:origin(item)+(uses.length?" · Assigned: "+uses.join(", "):""),alt:item.alt_text,caption:item.caption,status:approved?"Approved":"Draft",metadata:item.width+" × "+item.height,compact:true,management:'<button type="button" class="outline-button asset-open" data-asset-open="'+item.id+'">Image details ›</button>'});
 const drawer='<dialog class="asset-drawer" id="asset-'+item.id+'" aria-labelledby="asset-title-'+item.id+'"><header><div><span>Image details</span><h2 id="asset-title-'+item.id+'">'+esc(item.original_filename)+'</h2></div><button type="button" data-asset-close aria-label="Close image details">×</button></header><div class="asset-drawer-body">'+(signed?.signedUrl?'<img class="asset-preview" src="'+esc(signed.signedUrl)+'" alt="'+esc(item.alt_text)+'">':'')+'<p>'+esc(origin(item))+' · '+item.width+' × '+item.height+'</p><section class="library-placement"><h3>Website placement</h3>'+placements+'</section>'+details+history+'</div></dialog>';
 return {card,drawer};
 }));
 const drawerScript='<script>document.querySelectorAll("[data-asset-open]").forEach(b=>b.addEventListener("click",()=>document.getElementById("asset-"+b.dataset.assetOpen).showModal()));document.querySelectorAll("[data-asset-close]").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));</script>';
 const drawerStyles='.asset-removal{border-top:1px solid #dce6dd;margin-top:20px;padding-top:12px}.asset-removal p{font-size:13px;color:#647770}.asset-removal button,.cleanup-controls button{padding:8px 12px;border:1px solid #dce6dd;border-radius:7px;background:white;cursor:pointer}.asset-removal .danger-text{color:#a12626}.asset-removal .danger-button{background:#a12626;color:white;border-color:#a12626}.asset-removal label input[type=checkbox]{display:inline;width:auto;margin-right:6px}.cleanup-controls{margin-bottom:14px;font-size:12px;color:#647770}.asset-history{border-top:1px solid #dce6dd;margin-top:20px;padding-top:12px}.asset-history h4{font-size:13px;margin:14px 0 8px}.asset-history ol,.asset-history ul{list-style:none;padding:0;margin:0}.asset-history li{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #edf0ee}.asset-history li img{width:56px;height:48px;object-fit:contain;border-radius:5px;background:#f4f6f5}.asset-history li strong,.asset-history li span{display:block;font-size:12px;overflow-wrap:anywhere}.asset-history li span{color:#647770}.asset-history dl{display:grid;grid-template-columns:90px 1fr;font-size:12px;gap:5px}.asset-history dd{margin:0;overflow-wrap:anywhere}.asset-open{width:100%;display:flex;justify-content:space-between;align-items:center;margin-top:8px}.asset-drawer{position:fixed;inset:0 0 0 auto;margin:0;width:min(480px,100vw);max-width:100vw;height:100dvh;max-height:100dvh;border:0;border-radius:0;padding:0;background:white;color:#203631;box-shadow:-12px 0 48px #172e2b26;overflow:auto}.asset-drawer::backdrop{background:#172e2b66}.asset-drawer header{position:sticky;top:0;background:white;display:flex;align-items:start;justify-content:space-between;gap:12px;padding:20px;border-bottom:1px solid #dce6dd;z-index:1}.asset-drawer header span{font-size:12px;color:#647770}.asset-drawer h2{font-size:18px;margin:4px 0;overflow-wrap:anywhere}.asset-drawer header button{border:0;background:#f1f5f2;border-radius:8px;font-size:24px;cursor:pointer;width:36px;height:36px;flex-shrink:0}.asset-drawer-body{padding:20px}.asset-preview{width:100%;max-height:300px;object-fit:contain;background:#f4f6f5;border-radius:8px}.asset-drawer h3{font-size:15px}.asset-drawer details{border-top:1px solid #dce6dd;padding:12px 0}.asset-drawer summary{cursor:pointer;color:#205d4e;font-weight:600}.asset-drawer .actions button{border-radius:7px}';
 const shared=(await listSharedMedia()).filter(a=>a.publication_status==="approved");
 const browsingShared=request.nextUrl.searchParams.get("folder")==="shared";
 const base="/admin/websites/"+id+"/media";
 const tabs=libraryTabs([{label:"Website media",href:base,active:!browsingShared,count:data.length},{label:"Shared media",href:base+"?folder=shared",active:browsingShared,count:shared.length+sharedSchoolMediaOptions.length}]);
 const cfg=isWebsiteConfig(website.config)?website.config:null;
 const sharedCards=[...sharedSchoolMediaOptions.map(a=>({url:a.url,label:a.label,alt:a.alt,caption:sharedDrivingSchoolImages.hero.caption,description:"Template default",width:1536,height:1024})),...shared.map(a=>({url:"/api/shared-media/"+a.id,label:a.label,alt:a.alt_text,caption:a.caption,description:"Approved shared asset",width:a.width,height:a.height}))].map(a=>{
 const hero=!!cfg&&(cfg.hero.imageUrl||sharedDrivingSchoolImages.hero.url)===a.url;
 const portrait=!!cfg&&(cfg.instructor.photoUrl||sharedDrivingSchoolImages.instructor.url)===a.url;
 const button=(placement:"hero"|"instructor")=>{const result=assessImagePlacement(placement,a.width,a.height);if(result!=="suitable")return '<span class="library-unassigned">'+(result==="requires-crop"?"Requires cropping":"Resolution too low")+'</span>';return '<button type="submit" name="action" value="assign-shared-'+placement+'">Assign</button>';}
 const placements=cfg?'<form method="post" action="'+base+'?folder=shared"><input type="hidden" name="shared_url" value="'+esc(a.url)+'">'+placementRow("Hero photograph",hero,button("hero"))+placementRow("Instructor portrait",portrait,button("instructor"))+'</form>':"";
 const resets=cfg?'<form method="post" action="'+base+'?folder=shared"><input type="hidden" name="shared_url" value="'+esc(a.url)+'"><div class="actions">'+(hero&&cfg.hero.imageUrl===a.url?'<button name="action" value="reset-shared-hero">Reset hero</button>':'')+(portrait&&cfg.instructor.photoUrl===a.url?'<button name="action" value="reset-shared-instructor">Reset portrait</button>':'')+'</div></form>':"";
 return mediaCard({url:a.url,title:a.label,source:a.description,alt:a.alt,caption:a.caption,status:"Approved",placements,management:resets});
 }).join("");
 const sharedNotice=request.nextUrl.searchParams.has("result")?'<p role="status">'+(request.nextUrl.searchParams.get("result")==="saved"?"Website image assignment saved.":"Unable to update image assignment.")+'</p>':"";
 const websiteBody='<div class="media-toolbar"><div><h2>Media library</h2><p class="muted">Manage and browse imagery for this website.</p></div><button type="button" class="button" data-upload>+ Upload image</button></div><div class="media-count">'+visible.length+' images · Private until approved for use</div>'+(request.nextUrl.searchParams.has("result")?'<p role="status">'+(request.nextUrl.searchParams.get("result")==="enhanced"?"Enhanced photograph saved as a draft. Review and approve it before assignment.":request.nextUrl.searchParams.get("result")==="saved"?"Media saved.":request.nextUrl.searchParams.get("result")==="cleanup-complete"?"Cleanup batch completed.":request.nextUrl.searchParams.get("result")==="cleanup-pending"?"Image removed from catalogue; storage cleanup pending.":request.nextUrl.searchParams.get("result")==="in-use"?"Remove the image from website sections before archiving.":"Unable to save media. Check the file and try again.")+'</p>':'')+''+mediaUploadDialog(false)+filters+'<div class="library-grid">'+(cards.map(x=>x.card).join("")||'<section class="panel media-empty"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m3 17 5-5 4 4 4-6 5 7"/></svg><h2>No images yet</h2><p class="muted">Add your school logo, instructor portrait or website images.</p><button type="button" class="button" data-upload>Upload your first image</button></section>')+'</div><details class="panel media-maintenance"><summary>Storage maintenance</summary><p class="muted">Retry outstanding physical image deletions for this website.</p><form method="post"><button name="action" value="retry-cleanup">Retry pending cleanup</button></form></details>'+cards.map(x=>x.drawer).join("")+drawerScript+mediaUploadScript+cropDialogScript+enhancementModal+enhancementScript;
 const body=browsingShared?'<div class="library-heading"><div><h2>Media library</h2><p>Browse reusable Yotion imagery without leaving this website.</p></div><a class="library-manage-link" href="/admin/shared-media" target="_blank" rel="noopener">Manage shared media <span aria-hidden="true">↗</span></a></div>'+tabs+'<section class="library-surface">'+sharedNotice+'<div class="library-grid">'+sharedCards+'</div></section>':websiteBody.replace('<div class="media-count">',tabs+'<div class="library-surface"><div class="media-count">').replace('<details class="panel media-maintenance">','</div><details class="panel media-maintenance">');
 return new NextResponse(customerWorkspaceShell({id,school:website.school_name,active:"media",navigation:websiteWorkspaceNavigation(id,website.request_id,website.order_reference,website.order_test),status:website.status,body,styles:mediaVisualStyles+drawerStyles+".customer-media-filters{display:flex;gap:12px;align-items:end;flex-wrap:wrap;margin:12px 0}.customer-media-filters label{font-size:12px}.customer-media-filters input,.customer-media-filters select{display:block;padding:8px;border:1px solid #dce6dd;border-radius:7px}.asset-drawer form label{display:block;margin:8px 0}.asset-drawer form input:not([type=hidden]){display:block;width:100%;padding:8px}.asset-drawer .actions{display:flex;gap:8px;flex-wrap:wrap}"+enhancementStyles+cropDialogStyles+mediaLibraryStyles+mediaUploadStyles+mediaCardStyles+".media-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin-top:16px;align-items:start}.media-card{background:white;border:1px solid var(--line);border-radius:14px;overflow:hidden}.media-card img,.media-placeholder{display:block;width:100%;height:180px;object-fit:contain;background:#f4f6f5}.media-placeholder{display:grid;place-items:center}.media-details{padding:14px}.media-title{display:flex;align-items:start;justify-content:space-between;gap:8px}.media-title strong{overflow-wrap:anywhere;font-size:13px}.media-status{font-size:11px;background:#edf0ee;padding:3px 8px;border-radius:999px;white-space:nowrap}.media-status.approved{background:#e4f1e8;color:#205d4e}.media-meta,.media-usage{font-size:12px;margin:6px 0}.media-usage{color:var(--muted)}.media-card details{border-top:1px solid var(--line);margin-top:12px;padding-top:10px}.media-card summary,.media-maintenance summary{cursor:pointer;font-weight:600;color:var(--brand)}.media-upload form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 16px;align-items:end}.media-upload form>p{align-self:center}.media-upload form>button{justify-self:start}.media-grid form label,.media-upload label{display:block;margin:6px 0;font-size:12px}.media-grid form input:not([type=hidden]),.media-upload input{display:block;width:100%;padding:9px;border:1px solid var(--line);border-radius:7px;margin-top:4px}.media-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.media-actions button,.media-upload button,.media-maintenance button{background:white;color:var(--brand);border:1px solid var(--line);border-radius:7px;padding:8px 10px;cursor:pointer;font-size:12px}.media-upload button,.media-actions button[value=approve]{background:var(--brand);color:white}.media-actions .danger{color:#a52d2d}.media-maintenance{margin-top:16px}.media-empty{grid-column:1/-1}@media(max-width:650px){.media-upload form{grid-template-columns:1fr}}.media-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.media-toolbar h2,.media-toolbar p{margin:0}.media-toolbar h2{font-size:20px}.media-toolbar button,.media-empty button{border:0;cursor:pointer}.media-count{font-size:12px;color:var(--muted)}.media-empty{min-height:280px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px}.media-empty svg{color:#82978c}.media-empty h2,.media-empty p{margin:0}.media-upload{width:min(480px,calc(100% - 32px));border:1px solid var(--line);border-radius:16px;padding:20px;color:var(--ink);box-shadow:0 16px 60px #172e2b33}.media-upload::backdrop{background:#172e2b66}.upload-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.upload-heading h2{margin:0;font-size:18px}.media-upload form{grid-template-columns:1fr}.media-upload .upload-zone{display:grid;justify-items:center;gap:8px;border:1px dashed #a9bbb1;border-radius:12px;background:#f7f9f8;padding:20px;color:var(--brand)}.upload-zone span{font-size:12px;color:var(--muted)}.media-upload .upload-zone input{background:white}.media-upload button[data-close-upload]{background:white;color:var(--ink);font-size:20px}"}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"}});
 }catch(e){console.error("Media library unavailable",e);return new NextResponse("Media library temporarily unavailable",{status:503})}
}
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await params;if(!uuid.test(id))return new NextResponse("Not found",{status:404});
 const back=(result:string)=>{const url=new URL("/admin/websites/"+id+"/media",request.url);url.searchParams.set("result",result);if(request.nextUrl.searchParams.get("folder")==="shared")url.searchParams.set("folder","shared");return NextResponse.redirect(url,303)};
 try{
 const website=await site(id);if(!website)return new NextResponse("Not found",{status:404});
 const form=await request.formData(),action=form.get("action"),alt=String(form.get("alt")||"").slice(0,250),caption=String(form.get("caption")||"").slice(0,500);
 if(action==="assign-shared-hero"||action==="assign-shared-instructor"||action==="reset-shared-hero"||action==="reset-shared-instructor"){
 if(!isWebsiteConfig(website.config))return back("failed");
 const url=String(form.get("shared_url")||""),assetId=sharedMediaId(url);
 if(assetId){const asset=await getSharedMedia(assetId);if(asset?.publication_status!=="approved")return back("failed");if(action.startsWith("assign-")&&assessImagePlacement(action==="assign-shared-hero"?"hero":"instructor",asset.width,asset.height)!=="suitable")return back("failed");}
 else if(!isSharedSchoolMedia(url)||action==="assign-shared-instructor")return back("failed");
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
 else if(action==="enhance"){const mediaId=String(form.get("id")||""),placement=form.get("placement");if(!uuid.test(mediaId)||(placement!=="hero"&&placement!=="instructor"))return back("failed");if(!process.env.OPENAI_API_KEY)return back("enhance-config");await enhanceWebsiteImage(website.id,mediaId,placement);return back("enhanced");}
 else if(action==="crop"){const mediaId=String(form.get("media_id")||""),placement=form.get("placement");if(!uuid.test(mediaId)||(placement!=="hero"&&placement!=="instructor"))return back("failed");await cropWebsiteImage(website.id,mediaId,placement,JSON.parse(String(form.get("crop")||"")));}
 else if(action==="update"){const mediaId=String(form.get("media_id")||"");if(!uuid.test(mediaId))return back("failed");if(!await updateMedia(website.id,mediaId,alt,caption))return back("failed");}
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
 if(!await setMediaApproval(website.id,mediaId,true))return back("failed");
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
