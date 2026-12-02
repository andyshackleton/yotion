import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../../../lib/yotion-admin-auth";
import {getMedia} from "../../../../../../../lib/yotion-media-repository";
import {db} from "../../../../../../../lib/yotion-db";
import {MEDIA_BUCKET} from "../../../../../../../lib/yotion-media";
export const dynamic="force-dynamic";
export async function GET(_request:NextRequest,{params}:{params:Promise<{id:string;mediaId:string}>}){
 const missing=()=>new NextResponse("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
 if(!await isAdmin())return missing();
 const {id,mediaId}=await params;
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!uuid.test(id)||!uuid.test(mediaId))return missing();
 try{
 const media=await getMedia(mediaId);
 if(!media||media.website_id!==id||media.publication_status!=="approved"||!media.storage_path.startsWith("websites/"+id+"/"))return missing();
 const {data,error}=await db().storage.from(MEDIA_BUCKET).download(media.storage_path);
 if(error||!data)return missing();
 return new NextResponse(data,{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }catch{return missing();}
}
