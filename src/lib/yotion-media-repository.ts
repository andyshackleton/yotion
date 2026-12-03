import "server-only";
import {db} from "./yotion-db";

export interface WebsiteMedia {
 id:string; website_id:string; storage_path:string; original_filename:string;
 mime_type:string; alt_text:string; caption:string; width:number; height:number;
 file_size:number; asset_purpose:"source"|"website"; publication_status:"draft"|"approved"; source_media_id?:string|null; crop_spec?:object|null; enhancement_spec?:object|null;
}
export async function listMedia(websiteId:string):Promise<WebsiteMedia[]> {
 const {data,error}=await db().rpc("yotion_admin_list_media",{p_website_id:websiteId});
 if(error)throw error;
 if(!Array.isArray(data))throw new Error("Invalid media catalogue response");
 return data as WebsiteMedia[];
}
export async function getMedia(mediaId:string):Promise<WebsiteMedia|null>{
 const {data,error}=await db().rpc("yotion_admin_get_media",{p_media_id:mediaId});
 if(error)throw error;
 return data as WebsiteMedia|null;
}
export async function registerMedia(media:Omit<WebsiteMedia,"publication_status"|"asset_purpose">&{asset_purpose?:"source"|"website";source_media_id?:string;crop_spec?:object;enhancement_spec?:object}):Promise<string>{
 const {data,error}=await db().rpc("yotion_admin_register_media",{p_media:media});
 if(error)throw error;
 if(typeof data!=="string")throw new Error("Media registration failed");
 return data;
}
export async function updateMedia(websiteId:string,mediaId:string,alt:string,caption:string):Promise<boolean>{
 const {data,error}=await db().rpc("yotion_admin_update_media",{p_website_id:websiteId,p_media_id:mediaId,p_alt:alt,p_caption:caption});
 if(error)throw error;
 return data===true;
}
export async function setMediaApproval(websiteId:string,mediaId:string,approved:boolean):Promise<boolean>{
 const {data,error}=await db().rpc("yotion_admin_set_media_approval",{p_website_id:websiteId,p_media_id:mediaId,p_approved:approved});
 if(error)throw error;
 return data===true;
}
export async function deleteMedia(websiteId:string,mediaId:string):Promise<"rejected"|"deleted"|"cleanup-pending">{
 const client=db();
 const {data,error}=await client.rpc("yotion_admin_delete_media",{p_website_id:websiteId,p_media_id:mediaId});
 if(error)throw error;
 if(typeof data!=="string")return "rejected";
 if(!data.startsWith("websites/"+websiteId+"/"))return "cleanup-pending";
 const removed=await client.storage.from("yotion-website-assets").remove([data]);
 if(removed.error)return "cleanup-pending";
 const completed=await client.rpc("yotion_admin_complete_media_cleanup",{p_storage_path:data});
 return completed.error||completed.data!==true?"cleanup-pending":"deleted";
}

export async function retryMediaCleanup(websiteId:string):Promise<{completed:number;pending:number}>{
 const client=db();
 const {data,error}=await client.rpc("yotion_admin_list_media_cleanup",{p_website_id:websiteId});
 if(error)throw error;
 if(!Array.isArray(data))throw new Error("Invalid cleanup queue");
 let completed=0,pending=0;
 for(const path of data){
  if(typeof path!=="string"||!path.startsWith("websites/"+websiteId+"/")){pending++;continue;}
  const removed=await client.storage.from("yotion-website-assets").remove([path]);
  if(removed.error){pending++;continue;}
  const ack=await client.rpc("yotion_admin_complete_media_cleanup",{p_storage_path:path});
  if(ack.error||ack.data!==true)pending++;else completed++;
 }
 return {completed,pending};
}
