import "server-only";
import {db} from "./yotion-db";
export const SHARED_MEDIA_BUCKET="yotion-shared-assets";
export interface SharedMedia {id:string;storage_path:string;label:string;alt_text:string;caption:string;width:number;height:number;file_size:number;asset_purpose:"source"|"website";publication_status:"draft"|"approved"|"archived";source_media_id?:string|null;crop_spec?:object|null;enhancement_spec?:object|null}
export async function listSharedMedia():Promise<SharedMedia[]>{
 const {data,error}=await db().rpc("yotion_admin_list_shared_media");
 if(error)throw error;
 if(!Array.isArray(data))throw Error("Invalid shared media catalogue");
 return data as SharedMedia[];
}
export async function getSharedMedia(id:string):Promise<SharedMedia|null>{
 const {data,error}=await db().rpc("yotion_get_shared_media",{p_id:id});
 if(error)throw error;
 return data as SharedMedia|null;
}
export async function registerSharedMedia(asset:Omit<SharedMedia,"publication_status"|"asset_purpose">&{asset_purpose?:"source"|"website";source_media_id?:string;crop_spec?:object;enhancement_spec?:object}):Promise<string>{
 const {data,error}=await db().rpc("yotion_admin_register_shared_media",{p_asset:asset});
 if(error)throw error;
 if(data!==asset.id)throw Error("Shared media registration failed");
 return data;
}
export async function updateSharedMedia(asset:Pick<SharedMedia,"id"|"label"|"alt_text"|"caption"|"publication_status">):Promise<boolean>{
 const {data,error}=await db().rpc("yotion_admin_update_shared_media",{p_id:asset.id,p_label:asset.label,p_alt:asset.alt_text,p_caption:asset.caption,p_status:asset.publication_status});
 if(error)throw error;
 return data===true;
}

export async function setSharedMediaPurpose(id:string,purpose:"source"|"website"){const {data,error}=await db().rpc("yotion_admin_set_shared_media_purpose",{p_id:id,p_purpose:purpose});if(error)throw error;return data===true;}
