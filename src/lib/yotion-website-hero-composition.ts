import {requireMediaAI} from "./yotion-order-media-permission";
import "server-only";
import {randomUUID} from "node:crypto";
import {db} from "./yotion-db";
import {getMedia,updateMedia,retryMediaCleanup} from "./yotion-media-repository";
import {getSharedMedia,SHARED_MEDIA_BUCKET} from "./yotion-shared-media-repository";
import {listTemplateMediaDefaults} from "./yotion-template-media-defaults";
import {composeHeroImage} from "./yotion-hero-composition";
import {generateImageMetadata} from "./yotion-image-metadata-generation";
import {assessImagePlacement} from "./yotion-image-placements";
import {MEDIA_BUCKET} from "./yotion-media";
export interface HeroComposition {media_id:string;website_id:string;instructor_media_id:string;vehicle_media_id:string;template_media_id:string;composition_spec:object;created_at:string}
export async function listHeroCompositions(websiteId:string):Promise<HeroComposition[]>{
 const {data,error}=await db().rpc("yotion_admin_list_hero_compositions",{p_website_id:websiteId});
 if(error||!Array.isArray(data))throw Error("Composition history unavailable");
 return data;
}
/** Administrator-only caller must verify same-origin request and permission to use references. */
export async function createWebsiteHero(websiteId:string,instructorId:string,vehicleId:string,expectedGuideId:string,previousMediaId?:string){
 if(instructorId===vehicleId)throw Error("Choose two distinct reference photographs.");
 const [instructor,car,defaults]=await Promise.all([getMedia(instructorId),getMedia(vehicleId),listTemplateMediaDefaults()]);
 if(!instructor||!car||[instructor,car].some(m=>m.website_id!==websiteId||m.storage_path!=="websites/"+websiteId+"/"+m.id+".webp"))throw Error("Invalid customer references.");
 await Promise.all([requireMediaAI(websiteId,instructorId),requireMediaAI(websiteId,vehicleId)]);
 const previous=previousMediaId?(await listHeroCompositions(websiteId)).find(c=>c.media_id===previousMediaId):undefined;
 if(previousMediaId&&(!previous||previous.instructor_media_id!==instructorId||previous.vehicle_media_id!==vehicleId||previous.template_media_id!==expectedGuideId))throw Error("Invalid regeneration references.");
 const guideId=previous?previous.template_media_id:defaults.find(d=>d.template_key==="driving-school"&&d.placement_key==="hero")?.shared_media_id;
 if(!guideId||guideId!==expectedGuideId)throw Error("Template hero changed or is unavailable. Refresh and review the guide.");
 const guide=await getSharedMedia(guideId);
 if(!guide||guide.publication_status!=="approved"||guide.asset_purpose!=="website"||guide.storage_path!=="shared/"+guideId+".webp"||assessImagePlacement("hero",guide.width,guide.height)!=="suitable")throw Error("Invalid template guide.");
 const client=db();
 async function download(bucket:string,path:string,size:number){
 const {data,error}=await client.storage.from(bucket).download(path);
 if(error||!data||data.size!==size)throw Error("Reference photograph unavailable.");
 return Buffer.from(await data.arrayBuffer());
 }
 const [i,c,g]=await Promise.all([download(MEDIA_BUCKET,instructor.storage_path,instructor.file_size),download(MEDIA_BUCKET,car.storage_path,car.file_size),download(SHARED_MEDIA_BUCKET,guide.storage_path,guide.file_size)]);
 const result=await composeHeroImage({instructor:i,car:c,guide:g});
 const id=randomUUID(),path="websites/"+websiteId+"/"+id+".webp";
 const uploaded=await client.storage.from(MEDIA_BUCKET).upload(path,result.data,{contentType:"image/webp",upsert:false});
 if(uploaded.error)throw Error("Hero upload failed.");
 const registered=await client.rpc("yotion_admin_register_hero_composition",{p_media:{id,website_id:websiteId,storage_path:path,original_filename:"AI composed hero.webp",mime_type:"image/webp",alt_text:"",caption:"",width:result.info.width,height:result.info.height,file_size:result.data.length,asset_purpose:"website"},p_instructor:instructorId,p_vehicle:vehicleId,p_template:guideId,p_spec:result.composition});
 if(registered.error||registered.data!==id){
 try{const existing=await getMedia(id);if(!existing){const queued=await client.rpc("yotion_admin_queue_failed_upload",{p_website_id:websiteId,p_storage_path:path});if(!queued.error&&queued.data===true)await retryMediaCleanup(websiteId);}}catch(e){console.error("Composition storage recovery pending",id,e);}
 throw Error("Unable to confirm hero registration. Refresh before retrying.");
 }
 let metadataGenerated=false;
 try{const metadata=await generateImageMetadata(result.data,"hero",false);metadataGenerated=await updateMedia(websiteId,id,metadata.altText,metadata.caption);}catch(e){console.error("Hero metadata generation failed; draft retained",id,e);}
 return {id,metadataGenerated};
}
