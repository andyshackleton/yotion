import {generateImageMetadata} from "./yotion-image-metadata-generation";
import {assessImagePlacement} from "./yotion-image-placements";
import "server-only";
import {randomUUID} from "node:crypto";
import {db} from "./yotion-db";
import {getSharedMedia,registerSharedMedia,updateSharedMedia,SHARED_MEDIA_BUCKET} from "./yotion-shared-media-repository";
import {extractPlacementImage} from "./yotion-image-extraction";
import {drivingSchoolImagePlacements,type DrivingSchoolImagePlacement} from "./yotion-image-placements";
import type {ImageCrop} from "./yotion-image-crop";
export async function createSharedCrop(sourceId:string,placement:DrivingSchoolImagePlacement,crop:ImageCrop){
 const source=await getSharedMedia(sourceId);
 if(!source||source.publication_status==="archived"||source.storage_path!=="shared/"+sourceId+".webp")throw Error("Invalid source");
 const bucket=db().storage.from(SHARED_MEDIA_BUCKET);
 const {data,error}=await bucket.download(source.storage_path);
 if(error||!data)throw Error("Source unavailable");
 const result=await extractPlacementImage(Buffer.from(await data.arrayBuffer()),placement,crop);
 const id=randomUUID(),path="shared/"+id+".webp",spec=drivingSchoolImagePlacements[placement];
 await registerSharedMedia({id,storage_path:path,label:(source.label+" — "+spec.label).slice(0,140),alt_text:"",caption:"",width:result.info.width,height:result.info.height,file_size:result.data.length,asset_purpose:assessImagePlacement(placement,result.info.width,result.info.height)==="suitable"?"website":"source",source_media_id:sourceId,crop_spec:{...crop,placement:spec.id,version:spec.version}});
 const uploaded=await bucket.upload(path,result.data,{contentType:"image/webp",upsert:false});
 if(uploaded.error)throw Error("Derived upload failed; private draft retained");
 if(assessImagePlacement(placement,result.info.width,result.info.height)==="suitable")try {
 const metadata=await generateImageMetadata(result.data,placement,true);
 await updateSharedMedia({id,label:metadata.name,alt_text:metadata.altText,caption:metadata.caption,publication_status:"draft"});
 }catch(e){console.error("Shared image metadata generation failed; draft retained",e);}
 return id;
}
