import {getSharedMedia} from "./yotion-shared-media-repository";
import {sharedMediaId} from "./yotion-shared-school-media";
import "server-only";
import {getMedia} from "./yotion-media-repository";
import type {WebsiteConfig} from "./yotion-website-config";
export async function resolveMediaMetadata(config:WebsiteConfig,websiteId:string):Promise<WebsiteConfig>{
 const result=structuredClone(config);
 const resolve=async(url?:string)=>{
 const sharedId=sharedMediaId(url);
 if(sharedId){const asset=await getSharedMedia(sharedId);return asset?.publication_status==="approved"?asset:null;}
 const id=url?.match(/^\/api\/website-media\/([0-9a-f-]{36})$/i)?.[1];
 if(!id)return null;
 const media=await getMedia(id);
 return media?.website_id===websiteId&&media.publication_status==="approved"?media:null;
 };
 const [hero,portrait]=await Promise.all([resolve(config.hero.imageUrl),resolve(config.instructor.photoUrl)]);
 if(hero){result.hero.imageAlt=hero.alt_text;result.hero.imageCaption=hero.caption;}
 if(portrait){result.instructor.photoAlt=portrait.alt_text;result.instructor.photoCaption=portrait.caption;}
 return result;
}
