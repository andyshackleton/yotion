import {enhanceSharedMedia} from "../../../lib/yotion-shared-media-enhancement";
import {assessImagePlacement,drivingSchoolImagePlacements,type DrivingSchoolImagePlacement} from "../../../lib/yotion-image-placements";
import type {SharedMedia} from "../../../lib/yotion-shared-media-repository";
import {cropDialog,cropDialogStyles,cropDialogScript} from "../../../lib/yotion-admin-crop-ui";
import {createSharedCrop} from "../../../lib/yotion-shared-media-crop";
import {mediaLibraryStyles,mediaCard,mediaCardStyles} from "../../../lib/yotion-admin-media-library-ui";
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
function enhancementActions(a:SharedMedia){
 if(a.publication_status==="archived")return "";
 return (["hero","instructor"] as DrivingSchoolImagePlacement[]).filter(p=>{const s=drivingSchoolImagePlacements[p];return a.width*s.aspectRatio[1]===a.height*s.aspectRatio[0]&&assessImagePlacement(p,a.width,a.height)==="insufficient-resolution";}).map(p=>`<form method="post" data-enhance><input type="hidden" name="action" value="enhance"><input type="hidden" name="id" value="${esc(a.id)}"><input type="hidden" name="placement" value="${p}"><button type="submit" class="outline-button">Enhance with AI — ${esc(drivingSchoolImagePlacements[p].label)}</button><p role="status" hidden>Enhancing photograph… Please keep this page open.</p></form>`).join("");
}

const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const field=(name:string,label:string,value="",max=250)=>'<label>'+label+'<input name="'+name+'" maxlength="'+max+'" value="'+esc(value)+'"'+(name==="label"?' required':'')+'></label>';
export async function GET(request:NextRequest){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 try{
 const assets=await listSharedMedia();
 const cards=assets.map(a=>mediaCard({url:"/admin/shared-media/image/"+a.id,title:a.label,source:a.asset_purpose==="source"?"Private source image":"Website image",alt:a.alt_text,caption:a.caption,status:a.publication_status==="approved"?"Approved":a.publication_status==="archived"?"Archived":"Draft",metadata:a.width+" × "+a.height,management:'<details><summary>Manage image</summary><form method="post"><input type="hidden" name="id" value="'+a.id+'">'+field("label","Image label",a.label,140)+field("alt","Alternative text",a.alt_text)+field("caption","Caption",a.caption,500)+'<div class="actions"><button name="action" value="update">Save details</button>'+(a.asset_purpose==="source"?'<button name="action" value="prepare-website">Prepare for website use</button>':a.publication_status==="approved"?'<button name="action" value="archive">Archive</button>':'<button name="action" value="approve">Approve for public use</button>')+'</div></form></details>'+ (a.publication_status!=="archived"?'<div class="actions">'+cropDialog({id:a.id,url:"/admin/shared-media/image/"+a.id,width:a.width,height:a.height,placement:"hero",submit:true})+cropDialog({id:a.id,url:"/admin/shared-media/image/"+a.id,width:a.width,height:a.height,placement:"instructor",submit:true})+enhancementActions(a)+'</div>':"")})).join("");
 const defaults=sharedSchoolMediaOptions.map(a=>mediaCard({url:a.url,title:a.label,source:"Built-in template default",alt:a.alt,caption:sharedDrivingSchoolImages.hero.caption,status:"Approved",metadata:a.roles.join(", ")})).join("");
 const result=request.nextUrl.searchParams.get("result");
 const notice=result?'<p role="status">'+(result==="enhanced"?"Enhanced photograph saved as a draft. Review and approve it before assignment.":result==="saved"?"Shared media saved.":"Unable to complete the action. Check the image or its current website assignments.")+'</p>':"";
 const body='<div class="library-heading"><div><h1>Shared media library</h1><p>Manage reusable template photographs and private source images.</p></div><button type="button" class="button" data-upload>Upload image</button></div>'+notice+mediaUploadDialog(true)+'<section class="library-surface consolidated-library"><p class="library-section-title">'+(assets.length+sharedSchoolMediaOptions.length)+' images · Template defaults and managed assets</p><div class="library-grid">'+defaults+cards+'</div></section>'+mediaUploadScript+cropDialogScript+'<script>document.querySelectorAll("form[data-enhance]").forEach(function(f){f.addEventListener("submit",function(e){if(f.dataset.busy){e.preventDefault();return;}if(!confirm("Create an AI-enhanced draft? This uses your OpenAI account.")){e.preventDefault();return;}f.dataset.busy="1";f.querySelector("button").disabled=true;f.querySelector("[role=status]").hidden=false;});});</script>';
 return new NextResponse(adminShell({title:"Shared media",section:"shared-media",body,styles:cropDialogStyles+mediaLibraryStyles+mediaUploadStyles+mediaCardStyles+".consolidated-library{margin-top:18px;border-top:1px solid #dce6dd;border-radius:12px}"+".heading{display:flex;align-items:center;justify-content:space-between;gap:16px}.shared-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,340px));gap:16px}.shared-card{background:white;border:1px solid #dce6dd;border-radius:12px;overflow:hidden}.shared-card img{width:100%;height:200px;object-fit:contain;background:#f4f6f5;display:block}.shared-card>div{padding:16px}.shared-card h2{font-size:16px;margin:0}label{display:block;margin:10px 0}label input{display:block;width:100%;padding:8px;margin-top:4px}.actions{display:flex;gap:8px;flex-wrap:wrap}.actions button{padding:8px;border:1px solid #dce6dd;background:white;color:#205d4e;cursor:pointer}dialog{width:min(480px,90vw);border:1px solid #dce6dd;border-radius:12px;padding:20px}dialog::backdrop{background:#172e2b66}.shared-empty{grid-column:1/-1;text-align:center;padding:28px}.shared-card details{border-top:1px solid #dce6dd;padding-top:10px}.shared-card summary{cursor:pointer;color:#205d4e;font-weight:600}.shared-card .actions button{border-radius:8px}.shared-card .actions button[value=approve]{background:#205d4e;color:white}.heading h1,.heading p{margin:0}.heading{margin-bottom:20px}"}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Frame-Options":"DENY"}});
 }catch(e){console.error("Shared media catalogue unavailable",e);return new NextResponse("Shared media temporarily unavailable",{status:503})}
}
export async function POST(request:NextRequest){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const back=(result:string)=>NextResponse.redirect(new URL("/admin/shared-media?result="+result,request.url),303);
 try{
 const form=await request.formData(),action=form.get("action");
 const label=String(form.get("label")||"").trim().slice(0,140),alt=String(form.get("alt")||"").trim().slice(0,250),caption=String(form.get("caption")||"").trim().slice(0,500);
 if(action==="enhance"){const id=String(form.get("id")||""),placement=form.get("placement");if(!uuid.test(id)||(placement!=="hero"&&placement!=="instructor"))return back("error");await enhanceSharedMedia(id,placement);return back("enhanced");}
 if(action==="crop"){const id=String(form.get("id")||""),placement=form.get("placement");if(!uuid.test(id)||(placement!=="hero"&&placement!=="instructor"))return back("error");await createSharedCrop(id,placement,JSON.parse(String(form.get("crop")||"")));return back("saved");}
 if(!label)return back("error");
 if(action==="upload"){const file=form.get("image");if(!(file instanceof File))return back("error");await uploadSharedImage(file,label,alt,caption);return back("saved")}
 const id=String(form.get("id")||"");if(!uuid.test(id))return back("error");
 const asset=await getSharedMedia(id);if(!asset)return back("error");
 if(action==="prepare-website"){return back(await setSharedMediaPurpose(id,"website")?"saved":"error");}
 if(action!=="update"&&action!=="approve"&&action!=="archive")return back("error");
 if(action==="approve"){
 if(asset.asset_purpose!=="website"||!alt)return back("error");
 const {data,error}=await db().storage.from(SHARED_MEDIA_BUCKET).download(asset.storage_path);
 if(error||!data||data.size!==asset.file_size)return back("error");
 }
 const status=action==="approve"?"approved":action==="archive"?"archived":asset.publication_status;
 return back(await updateSharedMedia({id,label,alt_text:alt,caption,publication_status:status})?"saved":"error");
 }catch(e){console.error("Shared media operation failed",e);return back("error")}
}
