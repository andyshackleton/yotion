import "server-only";
import {db} from "./yotion-db";
import type {WebsiteConfig} from "./yotion-website-config";
export async function resolveMediaMetadata(config:WebsiteConfig,websiteId:string):Promise<WebsiteConfig>{
 const result=structuredClone(config);
 const resolve=async(url?:string)=>{
 const id=url?.match(/^\/api\/website-media\/([0-9a-f-]{36})$/i)?.[1];
 if(!id)return null;
 const {data,error}=await db().schema("yotion").from("website_media").select("alt_text,caption").eq("website_id",websiteId).eq("id",id).eq("publication_status","approved").maybeSingle();
 if(error)throw error;
 return data;
 };
 const [hero,portrait]=await Promise.all([resolve(config.hero.imageUrl||config.instructor.photoUrl),resolve(config.instructor.photoUrl)]);
 if(hero){result.hero.imageAlt=hero.alt_text;result.hero.imageCaption=hero.caption;}
 if(portrait){result.instructor.photoAlt=portrait.alt_text;result.instructor.photoCaption=portrait.caption;}
 return result;
}
