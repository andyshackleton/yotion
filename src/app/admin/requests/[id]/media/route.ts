import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../../../lib/yotion-admin-csrf";
import {db} from "../../../../../lib/yotion-db";
import {customerWorkspaceShell} from "../../../../../lib/yotion-admin-workspace";
import {isWebsiteConfig} from "../../../../../lib/yotion-website-config";
import {uploadWebsiteImage,MEDIA_BUCKET} from "../../../../../lib/yotion-media";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function site(id:string){
 const client=db();
 const {data,error}=await client.schema("yotion").from("website_demos").select("id,school_name,status,config").eq("request_id",id).maybeSingle();
 if(error)throw error;
 return data;
}
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await params;if(!uuid.test(id))return new NextResponse("Not found",{status:404});
 try{
 const website=await site(id);if(!website)return new NextResponse("Create a website draft before adding media.",{status:404});
 const client=db();
 const {data,error}=await client.schema("yotion").from("website_media").select("*").eq("website_id",website.id).order("created_at",{ascending:false});
 if(error)throw error;
 const cards=await Promise.all((data||[]).map(async item=>{
 const {data:signed}=await client.storage.from(MEDIA_BUCKET).createSignedUrl(item.storage_path,300);
 return '<article class="media-card">'+(signed?'<img src="'+esc(signed.signedUrl)+'" alt="'+esc(item.alt_text)+'" loading="lazy">':'<p>Preview unavailable</p>')+'<div><strong>'+esc(item.original_filename)+'</strong><p class="muted">'+esc(item.width)+' × '+esc(item.height)+' · '+Math.ceil(item.file_size/1024)+' KB · '+esc(item.publication_status)+'</p><form method="post"><input type="hidden" name="media_id" value="'+esc(item.id)+'"><label>Alternative text<input name="alt" maxlength="250" value="'+esc(item.alt_text)+'"></label><label>Caption<input name="caption" maxlength="500" value="'+esc(item.caption)+'"></label><button name="action" value="update">Save details</button> <button name="action" value="approve">Approve image</button> <button name="action" value="assign-hero">Use as hero</button> <button name="action" value="assign-instructor">Use as instructor</button> <button name="action" value="assign-logo">Use as logo</button> <button name="action" value="unassign">Remove from website</button> <button name="action" value="archive">Archive unused image</button> <button name="action" value="delete" onclick="return confirm(&quot;Permanently delete this unused draft image?&quot;)">Delete permanently</button></form></div></article>';
 }));
 const body='<h2>Media library</h2><p class="muted">Upload and manage images for this website. Images remain private until approved for use.</p>'+(request.nextUrl.searchParams.has("result")?'<p role="status">'+(request.nextUrl.searchParams.get("result")==="saved"?"Media saved.":request.nextUrl.searchParams.get("result")==="in-use"?"Remove the image from website sections before archiving.":"Unable to save media. Check the file and try again.")+'</p>':'')+'<section class="panel"><h2>Upload image</h2><form method="post" enctype="multipart/form-data"><label>Image<input required type="file" name="image" accept="image/jpeg,image/png,image/webp"></label><p class="muted">JPEG, PNG or WebP · up to 4 MiB</p><label>Alternative text<input name="alt" maxlength="250"></label><label>Caption<input name="caption" maxlength="500"></label><button name="action" value="upload">Upload image</button></form></section><div class="media-grid">'+(cards.join("")||'<p>No images uploaded yet.</p>')+'</div>';
 return new NextResponse(customerWorkspaceShell({id,school:website.school_name,active:"media",status:website.status,body,styles:".media-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:20px;margin-top:24px}.media-card{background:white;border:1px solid var(--line);border-radius:12px;overflow:hidden}.media-card img{width:100%;height:180px;object-fit:contain;background:#f4f6f5}.media-card>div{padding:16px}.container form label{display:block;margin:12px 0}.container form input:not([type=hidden]){display:block;width:100%;padding:9px;border:1px solid var(--line);border-radius:7px}.container form button{background:var(--brand);color:white;border:0;border-radius:8px;padding:10px 16px;cursor:pointer}"}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"}});
 }catch(e){console.error("Media library unavailable",e);return new NextResponse("Media library temporarily unavailable",{status:503})}
}
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await params;if(!uuid.test(id))return new NextResponse("Not found",{status:404});
 const back=(result:string)=>NextResponse.redirect(new URL("/admin/requests/"+id+"/media?result="+result,request.url),303);
 try{
 const website=await site(id);if(!website)return new NextResponse("Not found",{status:404});
 const form=await request.formData(),action=form.get("action"),alt=String(form.get("alt")||"").slice(0,250),caption=String(form.get("caption")||"").slice(0,500);
 if(action==="upload"){const file=form.get("image");if(!(file instanceof File))return back("failed");await uploadWebsiteImage(website.id,file,alt,caption);}
 else if(action==="update"){const mediaId=String(form.get("media_id")||"");if(!uuid.test(mediaId))return back("failed");const {error}=await db().schema("yotion").from("website_media").update({alt_text:alt,caption,updated_at:new Date().toISOString()}).eq("id",mediaId).eq("website_id",website.id);if(error)throw error;}
 else if(action==="approve"||action==="assign-hero"||action==="assign-instructor"||action==="assign-logo"||action==="unassign"||action==="archive"||action==="delete"){
 const mediaId=String(form.get("media_id")||"");if(!uuid.test(mediaId))return back("failed");
 const client=db(),catalogue=client.schema("yotion");
 const {data:media,error}=await catalogue.from("website_media").select("id,publication_status,storage_path").eq("id",mediaId).eq("website_id",website.id).maybeSingle();
 if(error||!media)return back("failed");
 if(action==="delete"){
 if(!isWebsiteConfig(website.config)||media.publication_status!=="draft"||JSON.stringify(website.config).includes(mediaId))return back("in-use");
 if(!media.storage_path.startsWith("websites/"+website.id+"/"))return back("failed");
 const removed=await client.storage.from(MEDIA_BUCKET).remove([media.storage_path]);
 if(removed.error)throw removed.error;
 const deleted=await catalogue.from("website_media").delete().eq("id",mediaId).eq("website_id",website.id).eq("publication_status","draft");
 if(deleted.error)throw deleted.error;
 }else if(action==="archive"||action==="unassign"){
 if(!isWebsiteConfig(website.config))return back("failed");
 const config=structuredClone(website.config),url="/api/website-media/"+mediaId;
 const used=JSON.stringify(config).includes(url);
 if(action==="archive"){
 if(used)return back("in-use");
 const updated=await catalogue.from("website_media").update({publication_status:"draft",updated_at:new Date().toISOString()}).eq("id",mediaId).eq("website_id",website.id);
 if(updated.error)throw updated.error;
 }else{
 if(config.hero.imageUrl===url)delete config.hero.imageUrl;
 if(config.instructor.photoUrl===url)delete config.instructor.photoUrl;
 if(config.branding.logoUrl===url)delete config.branding.logoUrl;
 const saved=await client.rpc("yotion_admin_save_website_config",{p_request_id:id,p_config:config});
 if(saved.error||saved.data!==true)throw Error("Image unassignment failed");
 }
 }else if(action==="approve"){
 const updated=await catalogue.from("website_media").update({publication_status:"approved",updated_at:new Date().toISOString()}).eq("id",mediaId).eq("website_id",website.id);
 if(updated.error)throw updated.error;
 }else{
 if(media.publication_status!=="approved"||!isWebsiteConfig(website.config))return back("failed");
 const config=structuredClone(website.config);
 const url="/api/website-media/"+mediaId;
 if(action==="assign-hero")config.hero.imageUrl=url;
 if(action==="assign-instructor")config.instructor.photoUrl=url;
 if(action==="assign-logo")config.branding.logoUrl=url;
 const saved=await client.rpc("yotion_admin_save_website_config",{p_request_id:id,p_config:config});
 if(saved.error||saved.data!==true)throw Error("Image assignment failed");
 }
 }
 else return back("failed");
 return back("saved");
 }catch(e){console.error("Media operation failed",e);return back("failed")}
}
