import {NextRequest,NextResponse} from "next/server";
import {createHash} from "node:crypto";
import {getMedia} from "../../../../lib/yotion-media-repository";
import {db} from "../../../../lib/yotion-db";
import {isAdmin} from "../../../../lib/yotion-admin-auth";
import {MEDIA_BUCKET} from "../../../../lib/yotion-media";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const missing=()=>new NextResponse("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return missing();
 try{
 const client=db();
 const media=await getMedia(id);
 if(!media||!media.storage_path.startsWith("websites/"+media.website_id+"/"))return missing();
 let allowed=await isAdmin();
 if(!allowed&&media.publication_status==="approved"){
 const host=(request.headers.get("host")||"").toLowerCase().replace(/:\d+$/,"").replace(/\.$/,"");
 if(host.length<=253&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host)&&!["yotion.co.uk","www.yotion.co.uk","sample.yotion.co.uk","demo.yotion.co.uk"].includes(host)){
 const {data:site,error}=await client.rpc("yotion_resolve_published_website_domain",{p_hostname:host});
 allowed=!error&&!!site&&site.id===media.website_id;
 }
 const slug=request.nextUrl.searchParams.get("slug")||"",token=request.nextUrl.searchParams.get("token")||"";
 if(!allowed&&host==="demo.yotion.co.uk"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)&&/^[A-Za-z0-9_-]{32}$/.test(token)){
 const {data:site,error}=await client.rpc("yotion_get_website_demo",{p_slug:slug,p_access_hash:createHash("sha256").update(token).digest("hex")});
 allowed=!error&&!!site&&site.id===media.website_id;
 }
 }
 if(!allowed)return missing();
 const {data,error:downloadError}=await client.storage.from(MEDIA_BUCKET).download(media.storage_path);
 if(downloadError||!data)return missing();
 return new NextResponse(data,{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
 }catch{return missing()}
}
