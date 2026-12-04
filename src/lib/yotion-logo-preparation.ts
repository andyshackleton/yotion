import "server-only";
import sharp from "sharp";
import {randomUUID} from "node:crypto";
import {db} from "./yotion-db";
import {getMedia,registerMedia,retryMediaCleanup} from "./yotion-media-repository";
import {requireMediaAI} from "./yotion-order-media-permission";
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
export async function prepareWebsiteLogo(websiteId:string,sourceId:string,operation:"standard"|"remove-background"|"enhance-resolution"="standard"){
 const source=await getMedia(sourceId);
 if(!source||source.website_id!==websiteId||source.storage_path!=="websites/"+websiteId+"/"+sourceId+".webp")throw Error("Logo source unavailable.");
 const client=db(),bucket=client.storage.from("yotion-website-assets");
 const downloaded=await bucket.download(source.storage_path);
 if(downloaded.error||!downloaded.data||downloaded.data.size!==source.file_size)throw Error("Logo source unavailable.");
 const input=Buffer.from(await downloaded.data.arrayBuffer());
 if(operation!=="standard")await requireMediaAI(websiteId,sourceId);
 const result=operation==="standard"?await prepareLogoPixels(input):await prepareLogoWithAI(input,operation);
 const id=randomUUID(),path="websites/"+websiteId+"/"+id+".webp";
 const uploaded=await bucket.upload(path,result.data,{contentType:"image/webp",upsert:false});
 if(uploaded.error)throw Error("Prepared logo upload failed.");
 try{
  await registerMedia({id,website_id:websiteId,storage_path:path,original_filename:source.original_filename.slice(0,210)+(operation==="standard"?" — Prepared logo":operation==="remove-background"?" — AI background removal":" — AI resolution enhancement"),mime_type:"image/webp",alt_text:source.alt_text,caption:"",width:result.info.width,height:result.info.height,file_size:result.data.length,asset_purpose:"website",source_media_id:sourceId});
 }catch(error){
  try{const queued=await client.rpc("yotion_admin_queue_failed_upload",{p_website_id:websiteId,p_storage_path:path});if(!queued.error&&queued.data===true)await retryMediaCleanup(websiteId);else console.error("Logo cleanup queue failed",id);}catch(e){console.error("Logo cleanup recovery failed",id,e);}
  throw error;
 }
 return id;
}

/** Generative results require human comparison with the source before approval. */
async function prepareLogoWithAI(input:Buffer,operation:"remove-background"|"enhance-resolution"){
 const key=process.env.OPENAI_API_KEY;
 if(!key)throw Error("AI logo preparation is not configured.");
 const model=process.env.OPENAI_IMAGE_MODEL||"gpt-image-2.5-sunburst";
 const normalised=await sharp(input,{limitInputPixels:40000000,failOn:"error"}).rotate().png().toBuffer({resolveWithObject:true});
 const ratio=normalised.info.width/normalised.info.height;
 const size=ratio>1.25?"1536x1024":ratio<0.8?"1024x1536":"1024x1024";
 const form=new FormData();
 form.set("image",new Blob([new Uint8Array(normalised.data)],{type:"image/png"}),"logo.png");
 form.set("model",model);form.set("size",size);form.set("quality","high");form.set("n","1");form.set("output_format","png");form.set("background","transparent");
 form.set("prompt",(operation==="remove-background"?"Remove only the unwanted outer background. Preserve intentional filled areas inside the logo.":"Improve edge clarity and resolution of this exact logo.")+" Preserve every letter, spelling, colour, symbol, relative size and proportion. Do not redesign, add elements, stretch, crop or invent text. Keep the entire logo visible on a transparent canvas.");
 const response=await fetch("https://api.openai.com/v1/images/edits",{method:"POST",headers:{Authorization:"Bearer "+key},body:form,signal:AbortSignal.timeout(180000),cache:"no-store"});
 if(!response.ok)throw Error("AI logo preparation failed (HTTP "+response.status+").");
 const payload=await response.json() as {data?:{b64_json?:string}[]};
 const encoded=payload.data?.[0]?.b64_json;
 if(typeof encoded!=="string"||!encoded||encoded.length>24*1024*1024)throw Error("Invalid AI logo response.");
 const bytes=Buffer.from(encoded,"base64");
 const meta=await sharp(bytes,{limitInputPixels:40000000,failOn:"error"}).metadata();
 if(meta.format!=="png"||!meta.hasAlpha||(meta.pages||1)!==1)throw Error("AI output is not a transparent PNG.");
 const stats=await sharp(bytes).stats();
 if(stats.isOpaque)throw Error("AI output has no transparent pixels.");
 return prepareLogoPixels(bytes);
}
