import {canUseMediaAI,requireMediaAI} from "./yotion-order-media-permission";
import {generateImageMetadata} from "./yotion-image-metadata-generation";
import {enhancePlacementImage} from "./yotion-image-enhancement";
import {extractPlacementImage} from "./yotion-image-extraction";
import {assessImagePlacement,drivingSchoolImagePlacements,type DrivingSchoolImagePlacement} from "./yotion-image-placements";
import type {ImageCrop} from "./yotion-image-crop";
import {getMedia} from "./yotion-media-repository";
import "server-only";
import {optimiseWebsiteImage,MAX_UPLOAD} from "./yotion-image-optimisation";
import {randomUUID} from "node:crypto";
import {db} from "./yotion-db";
import {getWebsite} from "./yotion-website-repository";
import {registerMedia,retryMediaCleanup,updateMedia} from "./yotion-media-repository";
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

export async function cropWebsiteImage(websiteId:string,sourceId:string,placement:DrivingSchoolImagePlacement,crop:ImageCrop){
 const source=await getMedia(sourceId);
 if(!source||source.website_id!==websiteId||!source.storage_path.startsWith("websites/"+websiteId+"/"))throw Error("Invalid source");
 const client=db(),bucket=client.storage.from(MEDIA_BUCKET);
 const downloaded=await bucket.download(source.storage_path);
 if(downloaded.error||!downloaded.data)throw Error("Source unavailable");
 const {data,info}=await extractPlacementImage(Buffer.from(await downloaded.data.arrayBuffer()),placement,crop);
 const id=randomUUID(),path="websites/"+websiteId+"/"+id+".webp",spec=drivingSchoolImagePlacements[placement];
 const uploaded=await bucket.upload(path,data,{contentType:"image/webp",upsert:false});
 if(uploaded.error)throw Error("Derived upload failed");
 try{await registerMedia({id,website_id:websiteId,storage_path:path,original_filename:(source.original_filename+" — "+spec.label).slice(0,250),mime_type:"image/webp",alt_text:"",caption:"",width:info.width,height:info.height,file_size:data.length,asset_purpose:assessImagePlacement(placement,info.width,info.height)==="suitable"?"website":"source",source_media_id:sourceId,crop_spec:{...crop,placement:spec.id,version:spec.version}});}
 catch(error){const queued=await client.rpc("yotion_admin_queue_failed_upload",{p_website_id:websiteId,p_storage_path:path});if(!queued.error&&queued.data===true)await retryMediaCleanup(websiteId);else console.error("Derived media cleanup queue failed",id);throw error;}
 if(assessImagePlacement(placement,info.width,info.height)==="suitable")try{
 if(!await canUseMediaAI(websiteId,sourceId))return id;
 const metadata=await generateImageMetadata(data,placement,false);
 if(!await updateMedia(websiteId,id,metadata.altText,metadata.caption))throw Error("Metadata save failed");
 }catch(e){console.error("Customer crop metadata failed; draft retained",e);}
 return id;
}

/** Caller must authenticate the administrator and validate the same-origin request. */
export async function enhanceWebsiteImage(websiteId:string,sourceId:string,placement:DrivingSchoolImagePlacement){
 const spec=drivingSchoolImagePlacements[placement];
 if(!spec)throw Error("Invalid placement");
 const source=await getMedia(sourceId);
 if(!source||source.website_id!==websiteId||!source.storage_path.startsWith("websites/"+websiteId+"/"))throw Error("Invalid enhancement source");
 if(source.width*spec.aspectRatio[1]!==source.height*spec.aspectRatio[0]||assessImagePlacement(placement,source.width,source.height)!=="insufficient-resolution")throw Error("Only correctly cropped photographs below placement resolution can be enhanced.");
 const client=db(),bucket=client.storage.from(MEDIA_BUCKET);
 const downloaded=await bucket.download(source.storage_path);
 if(downloaded.error||!downloaded.data||downloaded.data.size!==source.file_size)throw Error("Source photograph unavailable");
 await requireMediaAI(websiteId,sourceId);
 const result=await enhancePlacementImage(Buffer.from(await downloaded.data.arrayBuffer()),placement);
 const id=randomUUID(),path="websites/"+websiteId+"/"+id+".webp";
 const uploaded=await bucket.upload(path,result.data,{contentType:"image/webp",upsert:false});
 if(uploaded.error)throw Error("Enhanced upload failed");
 try{
  await registerMedia({id,website_id:websiteId,storage_path:path,original_filename:source.original_filename.slice(0,236)+" — AI enhanced",mime_type:"image/webp",alt_text:source.alt_text,caption:source.caption,width:result.info.width,height:result.info.height,file_size:result.data.length,asset_purpose:"website",source_media_id:sourceId,enhancement_spec:result.enhancement});
 }catch(error){
  try{const queued=await client.rpc("yotion_admin_queue_failed_upload",{p_website_id:websiteId,p_storage_path:path});if(queued.error)throw queued.error;if(queued.data===true)await retryMediaCleanup(websiteId);}catch(cleanupError){console.error("Enhanced media cleanup recovery failed",id,cleanupError);}
  throw new Error("Enhanced image catalogue update failed",{cause:error});
 }
 try{
 const metadata=await generateImageMetadata(result.data,placement,false);
 if(!await updateMedia(websiteId,id,metadata.altText,metadata.caption))throw Error("Metadata save failed");
 }catch(e){console.error("Customer enhancement metadata failed; draft retained",e);}
 return id;
}
