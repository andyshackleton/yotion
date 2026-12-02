import {NextRequest,NextResponse} from "next/server";
import {getSharedMedia,SHARED_MEDIA_BUCKET} from "../../../../lib/yotion-shared-media-repository";
import {db} from "../../../../lib/yotion-db";
import {isAdmin} from "../../../../lib/yotion-admin-auth";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function GET(_request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const missing=()=>new NextResponse("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))return missing();
 try{
 const asset=await getSharedMedia(id);
 if(!asset||asset.storage_path!=="shared/"+id+".webp")return missing();
 if(asset.publication_status!=="approved"&&!await isAdmin())return missing();
 const {data,error}=await db().storage.from(SHARED_MEDIA_BUCKET).download(asset.storage_path);
 if(error||!data)return missing();
 return new NextResponse(data,{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
 }catch{return missing()}
}
