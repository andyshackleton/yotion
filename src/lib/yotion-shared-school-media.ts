/** Centrally maintained illustrative imagery; never represents a customer's actual instructor. */
export const sharedDrivingSchoolImages={hero:{url:"/shared-media/driving-school/lesson-example.jpg",alt:"Illustrative driving lesson photograph",caption:"Illustrative image — not the actual instructor or vehicle"},instructor:{url:"/shared-media/driving-school/lesson-example.jpg",alt:"Illustrative instructor photograph",caption:"Illustrative image — not the actual instructor"}} as const;

export const sharedSchoolMediaOptions=[{url:sharedDrivingSchoolImages.hero.url,label:"Driving lesson — illustrative photograph",id:"driving-school-lesson-example",alt:sharedDrivingSchoolImages.hero.alt,roles:["Hero","Instructor"] as const}] as const;
export function isSharedSchoolMedia(url?:string):boolean{return !!url&&sharedSchoolMediaOptions.some(asset=>asset.url===url);}

export function sharedMediaId(url?:string):string|undefined{return url?.match(/^\/api\/shared-media\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/)?.[1];}
