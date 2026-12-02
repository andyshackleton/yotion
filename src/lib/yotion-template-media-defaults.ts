import "server-only";
import {db} from "./yotion-db";
import type {DrivingSchoolImagePlacement} from "./yotion-image-placements";
export interface TemplateMediaDefault {template_key:"driving-school";placement_key:DrivingSchoolImagePlacement;shared_media_id:string;updated_at:string}
export async function listTemplateMediaDefaults():Promise<TemplateMediaDefault[]>{
 const {data,error}=await db().rpc("yotion_list_template_media_defaults");
 if(error)throw error;
 if(!Array.isArray(data))throw Error("Invalid template defaults");
 return data as TemplateMediaDefault[];
}
export async function setTemplateMediaDefault(placement:DrivingSchoolImagePlacement,id:string|null){
 const {error}=await db().rpc("yotion_set_template_media_default",{p_template_key:"driving-school",p_placement_key:placement,p_shared_media_id:id});
 if(error)throw error;
}
