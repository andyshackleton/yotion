import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {getSharedMedia,SHARED_MEDIA_BUCKET} from "../../../../../lib/yotion-shared-media-repository";
import {db} from "../../../../../lib/yotion-db";
export const dynamic="force-dynamic";
export async function GET(_request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const missing=()=>new NextResponse("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
 if(!await isAdmin())return missing();
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))return missing();
 try{
 const asset=await getSharedMedia(id);
 if(!asset||asset.storage_path!=="shared/"+id+".webp")return missing();
 const {data,error}=await db().storage.from(SHARED_MEDIA_BUCKET).download(asset.storage_path);
 if(error||!data)return missing();
 return new NextResponse(data,{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }catch(e){console.error("Shared media admin preview failed",e);return missing()}
}
