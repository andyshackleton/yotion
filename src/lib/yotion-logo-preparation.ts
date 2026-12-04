import "server-only";
import sharp from "sharp";
import {randomUUID} from "node:crypto";
import {db} from "./yotion-db";
import {getMedia,registerMedia,retryMediaCleanup} from "./yotion-media-repository";
import {MAX_UPLOAD} from "./yotion-image-optimisation";

/** Trim only fully transparent borders; never infer that a solid background is disposable. */
export async function prepareLogoPixels(input:Buffer){
 const {data,info}=await sharp(input,{limitInputPixels:40000000,failOn:"error"}).rotate().ensureAlpha().raw().toBuffer({resolveWithObject:true});
 let left=info.width,top=info.height,right=-1,bottom=-1;
 for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
  if(data[(y*info.width+x)*info.channels+info.channels-1]!==0){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
 }
 if(right<left||bottom<top)throw Error("The logo is completely transparent.");
 const result=await sharp(data,{raw:{width:info.width,height:info.height,channels:info.channels}})
  .extract({left,top,width:right-left+1,height:bottom-top+1})
  .resize({width:1920,height:1920,fit:"inside",withoutEnlargement:true})
  .webp({lossless:true}).toBuffer({resolveWithObject:true});
 if(result.data.length>MAX_UPLOAD)throw Error("Prepared logo exceeds the media size limit.");
 return result;
}

/** Administrator authentication and same-origin checks are required at the caller. */
export async function prepareWebsiteLogo(websiteId:string,sourceId:string){
 const source=await getMedia(sourceId);
 if(!source||source.website_id!==websiteId||source.storage_path!=="websites/"+websiteId+"/"+sourceId+".webp")throw Error("Logo source unavailable.");
 const client=db(),bucket=client.storage.from("yotion-website-assets");
 const downloaded=await bucket.download(source.storage_path);
 if(downloaded.error||!downloaded.data||downloaded.data.size!==source.file_size)throw Error("Logo source unavailable.");
 const result=await prepareLogoPixels(Buffer.from(await downloaded.data.arrayBuffer()));
 const id=randomUUID(),path="websites/"+websiteId+"/"+id+".webp";
 const uploaded=await bucket.upload(path,result.data,{contentType:"image/webp",upsert:false});
 if(uploaded.error)throw Error("Prepared logo upload failed.");
 try{
  await registerMedia({id,website_id:websiteId,storage_path:path,original_filename:source.original_filename.slice(0,225)+" — Prepared logo",mime_type:"image/webp",alt_text:source.alt_text,caption:"",width:result.info.width,height:result.info.height,file_size:result.data.length,asset_purpose:"website",source_media_id:sourceId});
 }catch(error){
  try{const queued=await client.rpc("yotion_admin_queue_failed_upload",{p_website_id:websiteId,p_storage_path:path});if(!queued.error&&queued.data===true)await retryMediaCleanup(websiteId);else console.error("Logo cleanup queue failed",id);}catch(e){console.error("Logo cleanup recovery failed",id,e);}
  throw error;
 }
 return id;
}
