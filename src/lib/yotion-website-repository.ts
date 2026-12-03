import {importOrderMedia} from "./yotion-order-media-import";
import "server-only";
import {db} from "./yotion-db";
export async function getWebsite(id:string){
 const {data,error}=await db().rpc("yotion_admin_get_website",{p_website_id:id});
 if(error)throw error;
 return data;
}
export async function getOrderWebsite(reference:string){
 const {data,error}=await db().rpc("yotion_admin_get_order_website",{p_order_reference:reference});
 if(error)throw error;
 return data;
}
export async function linkOrderWebsite(reference:string,id:string){
 const {data,error}=await db().rpc("yotion_admin_link_order_to_website",{p_order_reference:reference,p_website_id:id});
 if(error)throw error;
 return data===true;
}

export async function createOrderWebsite(reference:string):Promise<string>{
 const {data,error}=await db().rpc("yotion_admin_create_order_website",{p_order_reference:reference});
 if(error)throw error;
 if(typeof data!=="string")throw Error("Website creation returned no identity");
 await importOrderMedia(data);
 return data;
}
export async function saveWebsite(id:string,config:import("./yotion-website-config").WebsiteConfig){
 const {data,error}=await db().rpc("yotion_admin_save_website_by_id",{p_website_id:id,p_config:config});
 if(error)throw error;
 return data===true;
}
export async function publishWebsite(id:string){
 const {data,error}=await db().rpc("yotion_admin_publish_website",{p_website_id:id});
 if(error)throw error;
 return data===true;
}
