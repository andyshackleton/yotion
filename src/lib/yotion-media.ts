import "server-only";
import {optimiseWebsiteImage,MAX_UPLOAD} from "./yotion-image-optimisation";
import {randomUUID} from "node:crypto";
import {db} from "./yotion-db";
import {getWebsite} from "./yotion-website-repository";
import {registerMedia,retryMediaCleanup} from "./yotion-media-repository";
export const MEDIA_BUCKET="yotion-website-assets";
export {MAX_UPLOAD} from "./yotion-image-optimisation";
export async function uploadWebsiteImage(websiteId:string,file:File,altText:string,caption:string){
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(websiteId))throw Error("Invalid website");
 if(!file.size||file.size>MAX_UPLOAD)throw Error("Choose an image under 4 MiB.");
 const client=db();
 if(!await getWebsite(websiteId))throw Error("Website unavailable");
 const {data,info}=await optimiseWebsiteImage(file);
 const id=randomUUID(),path="websites/"+websiteId+"/"+id+".webp";
 const bucket=client.storage.from(MEDIA_BUCKET);
 const upload=await bucket.upload(path,data,{contentType:"image/webp",upsert:false});
 if(upload.error)throw Error("Image upload failed");
 try{await registerMedia({id,website_id:websiteId,storage_path:path,original_filename:file.name.slice(0,250),mime_type:"image/webp",alt_text:altText.trim().slice(0,250),caption:caption.trim().slice(0,500),width:info.width,height:info.height,file_size:data.length});}catch(error){try{const queued=await client.rpc("yotion_admin_queue_failed_upload",{p_website_id:websiteId,p_storage_path:path});if(queued.error)throw queued.error;if(queued.data===true)await retryMediaCleanup(websiteId);}catch(cleanupError){console.error("Media cleanup recovery failed",id,cleanupError);}throw new Error("Image catalogue update failed",{cause:error});}
 return id;
}
