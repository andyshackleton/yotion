import {publicationContentIssues} from "./yotion-publication-readiness";
import {initialiseWebsiteDraft} from "./yotion-website-draft-initialisation";
import {paidOrderPreparationInput} from "./yotion-website-preparation-input";
import {isWebsiteConfig} from "./yotion-website-config";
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
 const website=await getWebsite(data);
 if(!website)throw Error("Website unavailable after creation");
 const configured=isWebsiteConfig(website.config);
 if(website.status==="draft"&&(website.config==null||
   (configured&&website.config.hero.headline==="Your road to feeling confident."))){
  const orders=await db().rpc("yotion_admin_paid_orders");
  if(orders.error||!Array.isArray(orders.data))throw Error("Customer brief unavailable");
  const order=orders.data.find((row:{order_reference:string})=>row.order_reference===reference);
  if(!order||!order.details)throw Error("Customer brief unavailable");
  const {config}=initialiseWebsiteDraft(paidOrderPreparationInput(order.details));
  const initialised=await db().rpc("yotion_admin_initialise_paid_website",{
   p_order_reference:reference,p_website_id:data,p_config:config,
  });
  if(initialised.error)throw initialised.error;
  if(!initialised.data&&!configured&&!isWebsiteConfig((await getWebsite(data))?.config))throw Error("Draft configuration could not be saved");
 }else if(!configured)throw Error("Existing website configuration requires review");
 await importOrderMedia(data);
 return data;
}
export async function saveWebsite(id:string,config:import("./yotion-website-config").WebsiteConfig){
 const {data,error}=await db().rpc("yotion_admin_save_website_by_id",{p_website_id:id,p_config:config});
 if(error)throw error;
 return data===true;
}
export async function publishWebsite(id:string){
 const website=await getWebsite(id);
 if(!website||publicationContentIssues(website.config).length)return false;
 const {data,error}=await db().rpc("yotion_admin_publish_website",{p_website_id:id});
 if(error)throw error;
 return data===true;
}
