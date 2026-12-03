import "server-only";
import {db} from "./yotion-db";
export async function importOrderMedia(websiteId:string){
 const client=db(),bucket=client.storage.from("yotion-website-assets");
 const {data,error}=await client.rpc("yotion_admin_pending_order_media",{p_website_id:websiteId});
 if(error||!Array.isArray(data))throw Error("Order photographs unavailable");
 for(const asset of data){
  const id=String(asset.id),source="orders/"+id+".webp",target="websites/"+websiteId+"/"+id+".webp";
  if(!/^[a-f0-9-]{36}$/i.test(id)||asset.storage_path!==source)throw Error("Invalid order photograph");
  const downloaded=await bucket.download(source);
  if(downloaded.error||!downloaded.data||downloaded.data.size!==asset.file_size)throw Error("Order photograph unavailable");
  const upload=await bucket.upload(target,downloaded.data,{contentType:"image/webp",upsert:false});
  if(upload.error){
   const existing=await bucket.download(target);
   if(existing.error||!existing.data||!Buffer.from(await existing.data.arrayBuffer()).equals(Buffer.from(await downloaded.data.arrayBuffer())))throw Error("Photograph copy failed");
  }
  const registered=await client.rpc("yotion_admin_import_order_media",{p_website_id:websiteId,p_id:id});
  if(registered.error||registered.data!==id)throw Error("Photograph association failed");
 }
}
