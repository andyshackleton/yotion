import {imageDetailsDrawer,drawerScript,drawerStyles,drawerControlStyles} from "../../../lib/yotion-admin-image-drawer";
import {generateImageMetadata} from "../../../lib/yotion-image-metadata-generation";
import {deleteSharedMedia,retrySharedMediaCleanup} from "../../../lib/yotion-shared-media-removal";
import {listTemplateMediaDefaults,setTemplateMediaDefault} from "../../../lib/yotion-template-media-defaults";
import {assessImagePlacement,drivingSchoolImagePlacements,type DrivingSchoolImagePlacement} from "../../../lib/yotion-image-placements";
import {enhanceSharedMedia} from "../../../lib/yotion-shared-media-enhancement";
import {enhancementActions,enhancementModal,enhancementScript,enhancementStyles} from "../../../lib/yotion-admin-enhancement-ui";
import {cropDialog,cropDialogStyles,cropDialogScript} from "../../../lib/yotion-admin-crop-ui";
import {createSharedCrop} from "../../../lib/yotion-shared-media-crop";
import {mediaVisualStyles,mediaLibraryStyles,mediaCard,mediaCardStyles} from "../../../lib/yotion-admin-media-library-ui";
import {mediaUploadDialog,mediaUploadScript,mediaUploadStyles} from "../../../lib/yotion-admin-media-ui";
import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../lib/yotion-admin-csrf";
import {adminShell} from "../../../lib/yotion-admin-shell";
import {sharedSchoolMediaOptions,sharedDrivingSchoolImages} from "../../../lib/yotion-shared-school-media";
import {listSharedMedia,getSharedMedia,updateSharedMedia,setSharedMediaPurpose,SHARED_MEDIA_BUCKET} from "../../../lib/yotion-shared-media-repository";
import {uploadSharedImage} from "../../../lib/yotion-shared-media-upload";
import {db} from "../../../lib/yotion-db";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export const maxDuration=240;

const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const field=(name:string,label:string,value="",max=250)=>'<label>'+label+'<input name="'+name+'" maxlength="'+max+'" value="'+esc(value)+'"'+(name==="label"?' required':'')+'></label>';
export async function GET(request:NextRequest){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 try{
 const [assets,assignments]=await Promise.all([listSharedMedia(),listTemplateMediaDefaults()]);
 const placements=["hero","instructor"] as const;
 const assigned=(id:string)=>assignments.some(d=>d.shared_media_id===id);
 const summary='<section class="default-summary"><div class="default-heading"><h2>Template defaults</h2><span>Driving school · '+assignments.length+' of 2 assigned</span></div><div class="default-grid">'+placements.map(p=>{
 const a=assets.find(a=>a.id===assignments.find(d=>d.placement_key===p)?.shared_media_id);
 const spec=drivingSchoolImagePlacements[p];
 const eligible=assets.filter(x=>x.publication_status==="approved"&&x.asset_purpose==="website"&&assessImagePlacement(p,x.width,x.height)==="suitable");
 const options=eligible.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===a?.id?' selected':'')+'>'+esc(x.label)+'</option>').join("");
 const picker='<form method="post" class="default-picker"><input type="hidden" name="placement" value="'+p+'"><label>Choose approved image<select name="id" required><option value="">Select image</option>'+options+'</select></label><button class="button" name="action" value="set-default">Save default</button></form>';
 return '<article class="default-card"><div class="default-thumb '+p+'">'+(a?'<img src="/admin/shared-media/image/'+a.id+'" alt="'+esc(a.alt_text)+'">':'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m3 17 5-5 4 4 4-6 5 7"/></svg>')+'</div><div class="default-info"><strong>'+esc(spec.label)+'</strong><span class="default-meta">'+spec.id+' · '+(a?a.width+' × '+a.height:spec.aspectRatio.join(':'))+'</span><span class="default-name" title="'+esc(a?.label||"")+'">'+(a?esc(a.label):'Not assigned')+'</span><details><summary>'+(a?'Change image':'Select image')+'</summary>'+(eligible.length?picker:'<p>No suitable approved images. Prepare and approve an image below.</p>')+(a?'<form method="post"><input type="hidden" name="placement" value="'+p+'"><button class="default-remove" name="action" value="clear-default">Remove default</button></form>':'')+'</details></div></article>';
 }).join("")+'</div></section>';
 const defaultActions=(a:typeof assets[number])=>placements.map(p=>{if(assignments.some(d=>d.placement_key===p&&d.shared_media_id===a.id))return '<span class="default-assigned">Default · '+esc(drivingSchoolImagePlacements[p].label)+'</span>';if(a.publication_status!=="approved"||a.asset_purpose!=="website"||assessImagePlacement(p,a.width,a.height)!=="suitable")return "";return '<form method="post"><input type="hidden" name="id" value="'+a.id+'"><input type="hidden" name="placement" value="'+p+'"><button name="action" value="set-default">'+(assignments.some(d=>d.placement_key===p)?"Replace default":"Set default")+' · '+esc(drivingSchoolImagePlacements[p].label)+'</button></form>';}).join("");

 const origin=(a:typeof assets[number])=>a.enhancement_spec?"AI enhanced":a.crop_spec?"Cropped":a.source_media_id?"Derived":"Uploaded";
 const history=(a:typeof assets[number])=>{
 const ancestors:typeof assets=[];const seen=new Set([a.id]);let parent=a.source_media_id;
 while(parent&&!seen.has(parent)){seen.add(parent);const source=assets.find(x=>x.id===parent);if(!source)break;ancestors.unshift(source);parent=source.source_media_id;}
 const children=assets.filter(x=>x.source_media_id===a.id);
 const entry=(x:typeof assets[number])=>'<li><img src="/admin/shared-media/image/'+esc(x.id)+'" alt="" loading="lazy"><div><strong>'+esc(x.label)+'</strong><span>'+esc(origin(x))+' · '+x.width+' × '+x.height+' · '+esc(x.publication_status)+'</span></div></li>';
 const spec=a.enhancement_spec as {provider?:string;model?:string;placement?:string;requestedSize?:string}|null|undefined;
 const crop=a.crop_spec as {placement?:string}|null|undefined;
 return '<section class="asset-history"><h3>Image history</h3><p>'+esc(origin(a))+'</p>'+(spec?'<dl><dt>Provider</dt><dd>'+esc(spec.provider||"Not recorded")+'</dd><dt>Model</dt><dd>'+esc(spec.model||"Not recorded")+'</dd><dt>Placement</dt><dd>'+esc(spec.placement||"Not recorded")+'</dd><dt>Requested size</dt><dd>'+esc(spec.requestedSize||"Not recorded")+'</dd></dl>':crop?'<p>Crop placement: '+esc(crop.placement||"Not recorded")+'</p>':'')+(ancestors.length?'<h4>Source history</h4><ol>'+ancestors.map(entry).join("")+'</ol>':a.source_media_id?'<p>Source record unavailable.</p>':'<p>No parent asset recorded.</p>')+'<h4>Direct derivatives ('+children.length+')</h4>'+(children.length?'<ul>'+children.map(entry).join("")+'</ul><p>Referenced source images must be retained while derivatives exist.</p>':'<p>No direct derivatives.</p>')+'</section>';
 };
 const filter=request.nextUrl.searchParams.get("filter")||"all";
 const q=(request.nextUrl.searchParams.get("q")||"").trim().slice(0,140);
 const matches=(label:string)=>label.toLowerCase().includes(q.toLowerCase());
 const visible=assets.filter(a=>matches(a.label)&&(filter==="archived"?a.publication_status==="archived":a.publication_status!=="archived"&&(filter==="uploaded"?origin(a)==="Uploaded":filter==="derived"?origin(a)!=="Uploaded":true)));
 const filters='<form method="get" class="catalogue-filters"><label>Search images<input name="q" value="'+esc(q)+'" placeholder="Search photographs"></label><label>Show<select name="filter">'+[["all","All active"],["uploaded","Uploaded"],["derived","Derived"],["archived","Archived"]].map(([v,l])=>'<option value="'+v+'"'+(filter===v?' selected':'')+'>'+l+'</option>').join("")+'</select></label><button class="button" type="submit">Apply</button><a href="/admin/shared-media">Reset</a></form>';
 const removal=(a:typeof assets[number])=>{
 const protectedDefault=assigned(a.id),hasChildren=assets.some(x=>x.source_media_id===a.id);
 const form=(action:string,label:string)=>'<form method="post"><input type="hidden" name="id" value="'+a.id+'"><button name="action" value="'+action+'">'+label+'</button></form>';
 return '<section class="asset-removal"><h3>Image removal</h3>'+(protectedDefault?'<p>Remove or replace the template default before removing this image.</p>':(a.publication_status==="archived"?form("restore","Restore to draft"):form("archive-image","Archive image"))+(hasChildren?'<p>Permanent deletion is blocked because derived images reference this source.</p>':a.publication_status==="approved"?'<p>Archive this image before permanently deleting it.</p>':'<details><summary class="danger-text">Permanently delete</summary><p>This removes the image record and stored photograph. This cannot be undone.</p><form method="post"><input type="hidden" name="id" value="'+a.id+'"><label><input type="checkbox" name="confirm" value="yes" required> I confirm permanent deletion</label><button class="danger-button" name="action" value="delete-image">Delete permanently</button></form></details>'))+'<p>Images assigned to websites are protected by the database.</p></section>';
 };
 const publication=(a:typeof assets[number])=>{
 const action=a.publication_status==="archived"?"":a.asset_purpose==="source"?"prepare-website":a.publication_status==="draft"?"approve":"";
 const label=action==="approve"?"Approve for public use":"Prepare for website use";
 return '<section class="asset-publication"><h3>Publication</h3><span class="library-status '+(a.publication_status==="approved"?"approved":"")+'">'+esc(a.publication_status)+'</span>'+(action?'<form method="post"><input type="hidden" name="id" value="'+a.id+'"><input type="hidden" name="label" value="'+esc(a.label)+'"><input type="hidden" name="alt" value="'+esc(a.alt_text)+'"><input type="hidden" name="caption" value="'+esc(a.caption)+'">'+(action==="approve"&&!a.alt_text.trim()?'<p>Generate image information or add alternative text in Edit metadata before approving.</p>':'<button class="button" name="action" value="'+action+'">'+label+'</button>')+'</form>':'')+'</section>';
 };
 const generateAction=(a:typeof assets[number])=>a.publication_status==="draft"&&a.asset_purpose==="website"?'<form method="post" class="metadata-generate"><input type="hidden" name="id" value="'+a.id+'"><button class="button" name="action" value="generate-metadata">✦ Generate image information</button><p class="metadata-help">AI suggests a name, alternative text and a caption where useful. An empty caption is valid. Replaces existing image information, not the photograph.</p></form>':"";
 const management=(a:typeof assets[number])=>'<p>'+esc(a.asset_purpose==="source"?"Private source image":"Website image")+'</p>'+generateAction(a)+'<details><summary>Edit metadata</summary><form method="post"><input type="hidden" name="id" value="'+a.id+'">'+field("label","Image name",a.label,140)+field("alt","Alternative text",a.alt_text)+'<p class="metadata-help">Describe the meaningful visual content for people who cannot see the image.</p>'+field("caption","Caption (optional)",a.caption,500)+'<p class="metadata-help">Additional context displayed alongside the photograph, where needed.</p>'+'<div class="actions"><button name="action" value="update">Save details</button>'+'</div></form></details>'+publication(a)+'<div class="actions">'+defaultActions(a)+'</div>'+ (a.publication_status!=="archived"?'<div class="actions">'+cropDialog({id:a.id,url:"/admin/shared-media/image/"+a.id,width:a.width,height:a.height,placement:"hero",submit:true})+cropDialog({id:a.id,url:"/admin/shared-media/image/"+a.id,width:a.width,height:a.height,placement:"instructor",submit:true})+enhancementActions({...a,url:"/admin/shared-media/image/"+a.id})+'</div>':"");
 const cards=visible.map(a=>mediaCard({url:"/admin/shared-media/image/"+a.id,title:a.label,source:origin(a),defaultPlacements:assignments.filter(d=>d.shared_media_id===a.id).map(d=>d.placement_key==="hero"?"Hero":"Instructor"),alt:a.alt_text,caption:a.caption,status:a.publication_status==="approved"?"Approved":a.publication_status==="archived"?"Archived":"Draft",metadata:a.width+" × "+a.height,management:'<button type="button" class="outline-button asset-open" data-asset-open="'+a.id+'">Image details <span aria-hidden="true">›</span></button>',compact:true})).join("");
 const drawers=visible.map(a=>imageDetailsDrawer({id:a.id,title:a.label,url:"/admin/shared-media/image/"+a.id,alt:a.alt_text,origin:origin(a),width:a.width,height:a.height,status:a.publication_status,management:management(a),history:history(a),removal:removal(a)})).join("");
 const defaults=(filter==="all"?sharedSchoolMediaOptions.filter(a=>matches(a.label)):[]).map(a=>mediaCard({url:a.url,title:a.label,source:"Built-in template default",alt:a.alt,caption:sharedDrivingSchoolImages.hero.caption,status:"Approved",metadata:a.roles.join(", "),compact:true})).join("");
 const result=request.nextUrl.searchParams.get("result");
 const notice=result?'<p role="status">'+(result==="metadata-saved"?"Image information saved.":result==="approved"?"Image approved for public use.":result==="metadata-generated"?"Image information generated. Review it before approval.":result==="metadata-failed"?"Unable to generate image information. Existing metadata is unchanged.":result==="metadata-pending"?"Image prepared for website use. Automatic metadata generation failed; edit metadata manually or retry when available.":result==="deleted"?"Image permanently deleted.":result==="cleanup-pending"?"Image removed from catalogue; storage cleanup is pending.":result==="cleanup-complete"?"Storage cleanup retry completed.":result==="cleanup-failed"?"Some storage cleanup entries remain pending.":result==="enhanced"?"Enhanced photograph saved as a draft. Review and approve it before assignment.":result==="saved"?"Shared media saved.":"Unable to complete the action. Check the image or its current website assignments.")+'</p>':"";
 const body='<div class="library-heading"><div><h1>Shared media library</h1><p>Manage reusable template photographs and private source images.</p></div><button type="button" class="button" data-upload>Upload image</button></div>'+notice+summary+mediaUploadDialog(true)+'<section class="library-surface consolidated-library"><p class="library-section-title">'+(visible.length+(filter==="all"?sharedSchoolMediaOptions.filter(a=>matches(a.label)).length:0))+' images · Media library</p>'+filters+'<details class="cleanup-controls"><summary>Storage maintenance</summary><form method="post"><button name="action" value="retry-cleanup">Retry pending storage cleanup</button></form></details><div class="library-grid">'+(defaults+cards||'<p class="library-empty">No matching images.</p>')+'</div></section>'+drawers+drawerScript+mediaUploadScript+cropDialogScript+enhancementModal+enhancementScript;
 return new NextResponse(adminShell({title:"Shared media",section:"shared-media",body,styles:mediaVisualStyles+drawerStyles+drawerControlStyles+".catalogue-filters{display:flex;align-items:end;gap:12px;flex-wrap:wrap;margin-bottom:16px}.catalogue-filters label{margin:0;font-size:12px}.catalogue-filters input,.catalogue-filters select{display:block;padding:8px;border:1px solid #dce6dd;border-radius:7px;margin-top:4px}.catalogue-filters a{font-size:13px;padding:8px}.default-summary{margin:18px 0}.default-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}.default-heading h2{font-size:16px;margin:0}.default-heading span,.default-meta{font-size:12px;color:#64776e}.default-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}.default-card{display:flex;align-items:flex-start;gap:14px;background:white;border:1px solid #dce6dd;border-radius:12px;padding:14px;min-width:0}.default-thumb{flex:0 0 100px;height:84px;display:grid;place-items:center;background:#f1f5f2;color:#82978c;border-radius:8px;overflow:hidden}.default-thumb img{width:100%;height:100%;object-fit:contain}.default-info{display:grid;gap:4px;min-width:0;flex:1}.default-info strong{font-size:14px}.default-name{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.default-info summary{font-size:13px;color:#205d4e;cursor:pointer;font-weight:600}.default-info details p{font-size:12px}.default-picker select{display:block;width:100%;max-width:100%;padding:7px;border:1px solid #dce6dd;border-radius:6px}.default-picker label{font-size:12px}.default-remove{border:0;background:none;color:#a12626;cursor:pointer;padding:8px 0;font-size:12px}.default-assigned{font-weight:600;color:#205d4e}@media(max-width:760px){.default-grid{grid-template-columns:1fr}}"+enhancementStyles+cropDialogStyles+mediaLibraryStyles+mediaUploadStyles+mediaCardStyles+".consolidated-library{margin-top:18px;border-top:1px solid #dce6dd;border-radius:12px}"+".heading{display:flex;align-items:center;justify-content:space-between;gap:16px}.shared-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,340px));gap:16px}.shared-card{background:white;border:1px solid #dce6dd;border-radius:12px;overflow:hidden}.shared-card img{width:100%;height:200px;object-fit:contain;background:#f4f6f5;display:block}.shared-card>div{padding:16px}.shared-card h2{font-size:16px;margin:0}label{display:block;margin:10px 0}label input{display:block;width:100%;padding:8px;margin-top:4px}.actions{display:flex;gap:8px;flex-wrap:wrap}.actions button{padding:8px;border:1px solid #dce6dd;background:white;color:#205d4e;cursor:pointer}dialog{width:min(480px,90vw);border:1px solid #dce6dd;border-radius:12px;padding:20px}dialog::backdrop{background:#172e2b66}.shared-empty{grid-column:1/-1;text-align:center;padding:28px}.shared-card details{border-top:1px solid #dce6dd;padding-top:10px}.shared-card summary{cursor:pointer;color:#205d4e;font-weight:600}.shared-card .actions button{border-radius:8px}.shared-card .actions button[value=approve]{background:#205d4e;color:white}.heading h1,.heading p{margin:0}.heading{margin-bottom:20px}"}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Frame-Options":"DENY"}});
 }catch(e){console.error("Shared media catalogue unavailable",e);return new NextResponse("Shared media temporarily unavailable",{status:503})}
}
export async function POST(request:NextRequest){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const back=(result:string)=>NextResponse.redirect(new URL("/admin/shared-media?result="+result,request.url),303);
 try{
 const form=await request.formData(),action=form.get("action");
 const label=String(form.get("label")||"").trim().slice(0,140),alt=String(form.get("alt")||"").trim().slice(0,250),caption=String(form.get("caption")||"").trim().slice(0,500);
 if(action==="generate-metadata"){
 const id=String(form.get("id")||"");if(!uuid.test(id))return back("error");
 const asset=await getSharedMedia(id);if(!asset||asset.publication_status!=="draft"||asset.asset_purpose!=="website")return back("error");
 try{
 const {data,error}=await db().storage.from(SHARED_MEDIA_BUCKET).download(asset.storage_path);
 if(error||!data||data.size!==asset.file_size)throw Error("Image unavailable");
 const placement=asset.width===asset.height?"instructor":asset.width*2===asset.height*3?"hero":"general";
 const metadata=await generateImageMetadata(Buffer.from(await data.arrayBuffer()),placement,true);
 if(!await updateSharedMedia({id,label:metadata.name,alt_text:metadata.altText,caption:metadata.caption,publication_status:"draft"}))throw Error("Metadata save failed");
 return NextResponse.redirect(new URL("/admin/shared-media?result=metadata-generated&asset="+id,request.url),303);
 }catch(e){console.error("Shared metadata generation failed",e);return back("metadata-failed");}
 }
 if(action==="retry-cleanup"){const result=await retrySharedMediaCleanup();return back(result.failed?"cleanup-failed":"cleanup-complete");}
 if(action==="delete-image"||action==="archive-image"||action==="restore"){const id=String(form.get("id")||"");if(!uuid.test(id))return back("error");if(action==="delete-image"){if(form.get("confirm")!=="yes")return back("error");const result=await deleteSharedMedia(id);return back(!result.deleted?"error":result.cleanupPending?"cleanup-pending":"deleted");}const asset=await getSharedMedia(id);if(!asset)return back("error");if(action==="restore"&&asset.publication_status!=="archived")return back("error");return back(await updateSharedMedia({id,label:asset.label,alt_text:asset.alt_text,caption:asset.caption,publication_status:action==="restore"?"draft":"archived"})?"saved":"error");}
 if(action==="set-default"||action==="clear-default"){const placement=form.get("placement");if(placement!=="hero"&&placement!=="instructor")return back("error");if(action==="clear-default"){await setTemplateMediaDefault(placement,null);return back("saved");}const id=String(form.get("id")||"");if(!uuid.test(id))return back("error");const asset=await getSharedMedia(id);if(!asset||asset.publication_status!=="approved"||asset.asset_purpose!=="website"||assessImagePlacement(placement,asset.width,asset.height)!=="suitable")return back("error");const {data,error}=await db().storage.from(SHARED_MEDIA_BUCKET).download(asset.storage_path);if(error||!data||data.size!==asset.file_size)return back("error");await setTemplateMediaDefault(placement,id);return back("saved");}
 if(action==="enhance"){const id=String(form.get("id")||""),placement=form.get("placement");if(!uuid.test(id)||(placement!=="hero"&&placement!=="instructor"))return back("error");if(!process.env.OPENAI_API_KEY)return back("enhance-config");await enhanceSharedMedia(id,placement);return back("enhanced");}
 if(action==="crop"){const id=String(form.get("id")||""),placement=form.get("placement");if(!uuid.test(id)||(placement!=="hero"&&placement!=="instructor"))return back("error");await createSharedCrop(id,placement,JSON.parse(String(form.get("crop")||"")));return back("saved");}
 if(!label)return back("error");
 if(action==="upload"){const file=form.get("image");if(!(file instanceof File))return back("error");await uploadSharedImage(file,label,alt,caption);return back("saved")}
 const id=String(form.get("id")||"");if(!uuid.test(id))return back("error");
 const asset=await getSharedMedia(id);if(!asset)return back("error");
 if(action==="prepare-website"){
 if(!await setSharedMediaPurpose(id,"website"))return back("error");
 if(!asset.alt_text.trim()){
 try{
 const {data,error}=await db().storage.from(SHARED_MEDIA_BUCKET).download(asset.storage_path);
 if(error||!data||data.size!==asset.file_size)throw Error("Image unavailable");
 const metadata=await generateImageMetadata(Buffer.from(await data.arrayBuffer()),"general",true);
 await updateSharedMedia({id,label:asset.label,alt_text:metadata.altText,caption:asset.caption||metadata.caption,publication_status:"draft"});
 }catch(e){console.error("Shared metadata generation failed; draft retained",e);return back("metadata-pending");}
 }
 return back("saved");
 }
 if(action!=="update"&&action!=="approve"&&action!=="archive")return back("error");
 if(action==="approve"){
 if(asset.asset_purpose!=="website"||!alt)return back("error");
 const {data,error}=await db().storage.from(SHARED_MEDIA_BUCKET).download(asset.storage_path);
 if(error||!data||data.size!==asset.file_size)return back("error");
 }
 const status=action==="approve"?"approved":action==="archive"?"archived":asset.publication_status;
 const saved=await updateSharedMedia({id,label,alt_text:alt,caption,publication_status:status});
 if(saved&&(action==="update"||action==="approve"))return NextResponse.redirect(new URL("/admin/shared-media?result="+(action==="approve"?"approved":"metadata-saved")+"&asset="+id,request.url),303);
 return back(saved?"saved":"error");
 }catch(e){console.error("Shared media operation failed",e);return back("error")}
}
