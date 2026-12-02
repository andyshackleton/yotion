import "server-only";
import {randomUUID} from "node:crypto";
import {db} from "./yotion-db";
import {optimiseWebsiteImage} from "./yotion-image-optimisation";
import {registerSharedMedia,SHARED_MEDIA_BUCKET} from "./yotion-shared-media-repository";
export async function uploadSharedImage(file:File,label:string,alt:string,caption:string){
 if(!label.trim())throw Error("Image label required");
 const {data,info}=await optimiseWebsiteImage(file);
 const id=randomUUID(),path="shared/"+id+".webp";
 // Reserve a private draft before uploading. A failed upload remains recoverable.
 await registerSharedMedia({id,storage_path:path,label:label.trim().slice(0,140),alt_text:alt.trim().slice(0,250),caption:caption.trim().slice(0,500),width:info.width,height:info.height,file_size:data.length});
 const result=await db().storage.from(SHARED_MEDIA_BUCKET).upload(path,data,{contentType:"image/webp",upsert:false});
 if(result.error)throw Error("Shared image upload failed; draft retained for recovery");
 return id;
}
