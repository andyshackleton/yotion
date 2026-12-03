import "server-only";
import {db} from "./yotion-db";
import {getMedia} from "./yotion-media-repository";
export async function canUseMediaAI(websiteId:string,mediaId:string):Promise<boolean>{
 const {data,error}=await db().rpc("yotion_admin_website_order_media",{p_website_id:websiteId});
 if(error||!Array.isArray(data))throw Error("Customer photograph permissions unavailable");
 const visited=new Set<string>();
 let current:string|null=mediaId;
 while(current){
  if(visited.has(current))throw Error("Invalid photograph ancestry");
  visited.add(current);
  const asset=await getMedia(current);
  if(!asset||asset.website_id!==websiteId)throw Error("Invalid photograph ownership");
  if(data.some(a=>a.website_media_id===current&&!a.ai_permission_at))return false;
  current=asset.source_media_id??null;
 }
 return true;
}
export async function requireMediaAI(websiteId:string,mediaId:string){
 if(!await canUseMediaAI(websiteId,mediaId))throw Error("The customer has not permitted AI processing of this photograph.");
}
