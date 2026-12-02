import {drivingSchoolImagePlacements,type DrivingSchoolImagePlacement} from "./yotion-image-placements";
export type ImageCrop={left:number;top:number;width:number;height:number};
export function cropLimits(placement:DrivingSchoolImagePlacement,width:number,height:number){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<=0||height<=0)return null;
 const spec=drivingSchoolImagePlacements[placement], [x,y]=spec.aspectRatio;
 const min=Math.max(Math.ceil(spec.minimum.width/x),Math.ceil(spec.minimum.height/y));
 const max=Math.min(Math.floor(width/x),Math.floor(height/y));
 return max<min?null:{min,max,x,y};
}
export function validateImageCrop(placement:DrivingSchoolImagePlacement,sourceWidth:number,sourceHeight:number,crop:ImageCrop):boolean{
 const limits=cropLimits(placement,sourceWidth,sourceHeight);
 if(!limits||!crop||![crop.left,crop.top,crop.width,crop.height].every(Number.isSafeInteger))return false;
 const {left,top,width,height}=crop;
 return left>=0&&top>=0&&width>=limits.min*limits.x&&height>=limits.min*limits.y&&width*limits.y===height*limits.x&&left+width<=sourceWidth&&top+height<=sourceHeight;
}
export function initialImageCrop(placement:DrivingSchoolImagePlacement,width:number,height:number):ImageCrop|null{
 const limits=cropLimits(placement,width,height);if(!limits)return null;
 const w=limits.max*limits.x,h=limits.max*limits.y;
 return {left:Math.floor((width-w)/2),top:Math.floor((height-h)/2),width:w,height:h};
}
