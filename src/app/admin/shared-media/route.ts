import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../lib/yotion-admin-csrf";
import {adminShell} from "../../../lib/yotion-admin-shell";
import {sharedSchoolMediaOptions} from "../../../lib/yotion-shared-school-media";
import {listSharedMedia,getSharedMedia,updateSharedMedia,SHARED_MEDIA_BUCKET} from "../../../lib/yotion-shared-media-repository";
import {uploadSharedImage} from "../../../lib/yotion-shared-media-upload";
import {db} from "../../../lib/yotion-db";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const field=(name:string,label:string,value="",max=250)=>'<label>'+label+'<input name="'+name+'" maxlength="'+max+'" value="'+esc(value)+'"'+(name==="label"?' required':'')+'></label>';
export async function GET(request:NextRequest){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 try{
 const assets=await listSharedMedia();
 const cards=assets.map(a=>'<article class="shared-card"><img src="/api/shared-media/'+a.id+'" alt="'+esc(a.alt_text)+'"><div><h2>'+esc(a.label)+'</h2><p>'+esc(a.publication_status)+' · '+a.width+' × '+a.height+'</p><form method="post"><input type="hidden" name="id" value="'+a.id+'">'+field("label","Image label",a.label,140)+field("alt","Alternative text",a.alt_text)+field("caption","Caption",a.caption,500)+'<div class="actions"><button name="action" value="update">Save details</button>'+(a.publication_status==="approved"?'<button name="action" value="archive">Archive</button>':'<button name="action" value="approve">Approve for public use</button>')+'</div></form></div></article>').join("");
 const defaults=sharedSchoolMediaOptions.map(a=>'<article class="shared-card"><img src="'+esc(a.url)+'" alt="'+esc(a.alt)+'"><div><h2>'+esc(a.label)+'</h2><p>Built-in template default · '+esc(a.roles.join(", "))+'</p></div></article>').join("");
 const result=request.nextUrl.searchParams.get("result");
 const notice=result?'<p role="status">'+(result==="saved"?"Shared media saved.":"Unable to complete the action. Check the image or its current website assignments.")+'</p>':"";
 const body='<div class="heading"><div><h1>Shared media library</h1><p>Reusable public imagery. Never upload private customer references here.</p></div><button type="button" class="button" id="open-upload">Upload image</button></div>'+notice+'<dialog id="upload"><form method="post" enctype="multipart/form-data"><h2>Upload shared image</h2><label>JPEG, PNG or WebP · up to 4 MiB<input type="file" name="image" accept="image/jpeg,image/png,image/webp" required></label>'+field("label","Image label","",140)+field("alt","Alternative text")+field("caption","Caption","",500)+'<div class="actions"><button name="action" value="upload">Upload private draft</button><button type="button" id="close-upload">Cancel</button></div></form></dialog><h2>Managed assets</h2><div class="shared-grid">'+(cards||'<p>No uploaded shared images yet.</p>')+'</div><h2>Built-in template imagery</h2><div class="shared-grid">'+defaults+'</div><script>const dialog=document.getElementById("upload");document.getElementById("open-upload").onclick=()=>dialog.showModal();document.getElementById("close-upload").onclick=()=>dialog.close();</script>';
 return new NextResponse(adminShell({title:"Shared media",section:"shared-media",body,styles:".heading{display:flex;align-items:center;justify-content:space-between;gap:16px}.shared-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,340px));gap:16px}.shared-card{background:white;border:1px solid #dce6dd;border-radius:12px;overflow:hidden}.shared-card img{width:100%;height:200px;object-fit:contain;background:#f4f6f5;display:block}.shared-card>div{padding:16px}.shared-card h2{font-size:16px;margin:0}label{display:block;margin:10px 0}label input{display:block;width:100%;padding:8px;margin-top:4px}.actions{display:flex;gap:8px;flex-wrap:wrap}.actions button{padding:8px;border:1px solid #dce6dd;background:white;color:#205d4e;cursor:pointer}dialog{width:min(480px,90vw);border:1px solid #dce6dd;border-radius:12px;padding:20px}dialog::backdrop{background:#172e2b66}"}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Frame-Options":"DENY"}});
 }catch(e){console.error("Shared media catalogue unavailable",e);return new NextResponse("Shared media temporarily unavailable",{status:503})}
}
export async function POST(request:NextRequest){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const back=(result:string)=>NextResponse.redirect(new URL("/admin/shared-media?result="+result,request.url),303);
 try{
 const form=await request.formData(),action=form.get("action");
 const label=String(form.get("label")||"").trim().slice(0,140),alt=String(form.get("alt")||"").trim().slice(0,250),caption=String(form.get("caption")||"").trim().slice(0,500);
 if(!label)return back("error");
 if(action==="upload"){const file=form.get("image");if(!(file instanceof File))return back("error");await uploadSharedImage(file,label,alt,caption);return back("saved")}
 const id=String(form.get("id")||"");if(!uuid.test(id))return back("error");
 const asset=await getSharedMedia(id);if(!asset)return back("error");
 if(action!=="update"&&action!=="approve"&&action!=="archive")return back("error");
 if(action==="approve"){
 if(!alt||!caption)return back("error");
 const {data,error}=await db().storage.from(SHARED_MEDIA_BUCKET).download(asset.storage_path);
 if(error||!data||data.size!==asset.file_size)return back("error");
 }
 const status=action==="approve"?"approved":action==="archive"?"archived":asset.publication_status;
 return back(await updateSharedMedia({id,label,alt_text:alt,caption,publication_status:status})?"saved":"error");
 }catch(e){console.error("Shared media operation failed",e);return back("error")}
}
