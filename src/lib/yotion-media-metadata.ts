import {listTemplateMediaDefaults} from "./yotion-template-media-defaults";
import {assessImagePlacement} from "./yotion-image-placements";
import {getSharedMedia} from "./yotion-shared-media-repository";
import {sharedMediaId} from "./yotion-shared-school-media";
import "server-only";
import {getMedia} from "./yotion-media-repository";
import type {WebsiteConfig} from "./yotion-website-config";
export async function resolveMediaMetadata(config:WebsiteConfig,websiteId:string):Promise<WebsiteConfig>{
 const result=structuredClone(config);
 if(!result.hero.imageUrl||!result.instructor.photoUrl){
  const defaults=await listTemplateMediaDefaults();
  const load=async(p:"hero"|"instructor")=>{
   const assignment=defaults.find(d=>d.template_key==="driving-school"&&d.placement_key===p);
   if(!assignment)return null;
   const asset=await getSharedMedia(assignment.shared_media_id);
   return asset?.publication_status==="approved"&&asset.asset_purpose==="website"&&assessImagePlacement(p,asset.width,asset.height)==="suitable"?asset:null;
  };
  const [heroDefault,portraitDefault]=await Promise.all([result.hero.imageUrl?null:load("hero"),result.instructor.photoUrl?null:load("instructor")]);
  if(heroDefault)result.hero.imageUrl="/api/shared-media/"+heroDefault.id;
  if(portraitDefault)result.instructor.photoUrl="/api/shared-media/"+portraitDefault.id;
 }
 const resolve=async(url?:string)=>{
 const sharedId=sharedMediaId(url);
 if(sharedId){const asset=await getSharedMedia(sharedId);return asset?.publication_status==="approved"?asset:null;}
 const id=url?.match(/^\/api\/website-media\/([0-9a-f-]{36})$/i)?.[1];
 if(!id)return null;
 const media=await getMedia(id);
 return media?.website_id===websiteId&&media.publication_status==="approved"?media:null;
 };
 const [hero,portrait]=await Promise.all([resolve(result.hero.imageUrl),resolve(result.instructor.photoUrl)]);
 if(hero){result.hero.imageAlt=hero.alt_text;result.hero.imageCaption=hero.caption;}
 if(portrait){result.instructor.photoAlt=portrait.alt_text;result.instructor.photoCaption=portrait.caption;}
 return result;
}
