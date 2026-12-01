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
