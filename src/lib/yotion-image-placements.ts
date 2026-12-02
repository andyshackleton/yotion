/** Versioned photographic placement contract for the driving school template.
 * Original media is independent of placement; cropping must not overwrite source assets.
 */
export const drivingSchoolImagePlacements = {
 hero: {id:"IMG-001",version:1,label:"Hero photograph",aspectRatio:[3,2],recommended:{width:1536,height:1024},minimum:{width:1200,height:800},composition:"Landscape photograph featuring the instructor and/or tuition vehicle.",configurationPath:"hero.imageUrl"},
 instructor: {id:"IMG-002",version:1,label:"Instructor portrait",aspectRatio:[1,1],recommended:{width:1024,height:1024},minimum:{width:600,height:600},composition:"Recognisable head-and-shoulders portrait of the instructor.",configurationPath:"instructor.photoUrl"}
} as const;
export type DrivingSchoolImagePlacement=keyof typeof drivingSchoolImagePlacements;
export type PlacementSuitability="suitable"|"requires-crop"|"insufficient-resolution";
export function assessImagePlacement(placement:DrivingSchoolImagePlacement,width:number,height:number):PlacementSuitability{
 const spec=drivingSchoolImagePlacements[placement];
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return "insufficient-resolution";
 const ratio=spec.aspectRatio[0]/spec.aspectRatio[1];
 const cropWidth=Math.min(width,height*ratio),cropHeight=Math.min(height,width/ratio);
 if(cropWidth<spec.minimum.width||cropHeight<spec.minimum.height)return "insufficient-resolution";
 return width*spec.aspectRatio[1]===height*spec.aspectRatio[0]?"suitable":"requires-crop";
}
