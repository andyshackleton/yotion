import "server-only";
import sharp from "sharp";
import {validateImageCrop,type ImageCrop} from "./yotion-image-crop";
import {type DrivingSchoolImagePlacement} from "./yotion-image-placements";
import {MAX_UPLOAD} from "./yotion-image-optimisation";
export async function extractPlacementImage(bytes:Buffer,placement:DrivingSchoolImagePlacement,crop:ImageCrop){
 if(placement!=="hero"&&placement!=="instructor")throw Error("Invalid placement");
 if(!bytes.length||bytes.length>MAX_UPLOAD)throw Error("Invalid source size");
 const source=sharp(bytes,{limitInputPixels:40000000,failOn:"error"});
 const meta=await source.metadata();
 if(!meta.format||!["jpeg","png","webp"].includes(meta.format)||(meta.pages||1)>1)throw Error("Unsupported source image");
 // Normalise orientation before interpreting source-pixel coordinates.
 const {data:normalised,info:dimensions}=await source.rotate().raw().toBuffer({resolveWithObject:true});
 if(!validateImageCrop(placement,dimensions.width,dimensions.height,crop))throw Error("Crop does not meet placement requirements");
 const {data,info}=await sharp(normalised,{raw:{width:dimensions.width,height:dimensions.height,channels:dimensions.channels}}).extract({left:crop.left,top:crop.top,width:crop.width,height:crop.height}).webp({quality:82}).toBuffer({resolveWithObject:true});
 if(data.length>MAX_UPLOAD||info.width!==crop.width||info.height!==crop.height)throw Error("Invalid derived image");
 return {data,info};
}
