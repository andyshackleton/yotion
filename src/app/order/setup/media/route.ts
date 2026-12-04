import {NextRequest,NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {db} from "../../../../lib/yotion-db";
import {isSameOriginPost} from "../../../../lib/yotion-admin-csrf";
import {optimiseWebsiteImage,MAX_UPLOAD} from "../../../../lib/yotion-image-optimisation";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const tokenPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"};
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers});
type Asset={id:string;storage_path:string;category:string;original_filename:string;width:number;height:number;ai_permission_at:string|null;website_media_id:string|null};
async function assets(token:string):Promise<Asset[]|null>{
 const {data,error}=await db().rpc("yotion_customer_order_media",{p_token:token});
 if(error)throw error;
 return Array.isArray(data)?data:null;
}
export async function GET(request:NextRequest){
 const token=request.nextUrl.searchParams.get("key")??"";
 if(!tokenPattern.test(token))return json({error:"Order unavailable"},404);
 try{
 const list=await assets(token);if(!list)return json({error:"Order unavailable"},404);
 const id=request.nextUrl.searchParams.get("image");
 if(id){
 const asset=list.find(a=>a.id===id);
 if(!asset||asset.storage_path!=="orders/"+asset.id+".webp")return json({error:"Photograph unavailable"},404);
 const result=await db().storage.from("yotion-website-assets").download(asset.storage_path);
 if(result.error||!result.data)return json({error:"Photograph unavailable"},404);
 return new Response(await result.data.arrayBuffer(),{headers:{...headers,"Content-Type":"image/webp"}});
 }
 return json(list.map(a=>({id:a.id,category:a.category,filename:a.original_filename,width:a.width,height:a.height,aiPermission:!!a.ai_permission_at,imported:!!a.website_media_id})));
 }catch{return json({error:"Photographs temporarily unavailable"},503);}
}
export async function POST(request:NextRequest){
 if(!isSameOriginPost(request))return json({error:"Forbidden"},403);
 const token=request.nextUrl.searchParams.get("key")??"";
 if(!tokenPattern.test(token))return json({error:"Order unavailable"},404);
 try{
 const list=await assets(token);if(!list)return json({error:"Order unavailable"},404);
 const length=Number(request.headers.get("content-length")||0);
 if(length>MAX_UPLOAD+65536)return json({error:"Choose a photograph under 4 MiB."},413);
 const form=await request.formData();
 const client=db(),bucket=client.storage.from("yotion-website-assets");
 if(form.get("action")==="remove"){
 const id=String(form.get("id")??"");
 if(!uuid.test(id))return json({error:"Invalid photograph"},400);
 const removed=await client.rpc("yotion_customer_remove_order_media",{p_token:token,p_id:id});
 if(removed.error)throw removed.error;
 if(removed.data!=="orders/"+id+".webp")return json({error:"Photograph cannot be removed"},409);
 const cleanup=await bucket.remove([removed.data]);
 if(cleanup.error)console.error("Order photograph storage cleanup required",id);
 return json({ok:true,cleanupPending:!!cleanup.error});
 }
 const category=String(form.get("category")??"");
 if(!["instructor","vehicle","other","logo"].includes(category)||form.get("permission")!=="yes")return json({error:"Choose a category and confirm permission."},400);
 const limit=category==="logo"?1:3;
 if(list.filter(a=>a.category===category).length>=limit)return json({error:category==="logo"?"Remove your existing logo before uploading another.":"Maximum three photographs per category."},409);
 const file=form.get("file");
 if(!(file instanceof File)||!file.size||file.size>MAX_UPLOAD)return json({error:"Choose a photograph under 4 MiB."},400);
 let image:Awaited<ReturnType<typeof optimiseWebsiteImage>>;
 try{image=await optimiseWebsiteImage(file,category==="logo");}catch{return json({error:"Choose a valid JPEG, PNG or WebP photograph."},400);}
 const id=randomUUID(),path="orders/"+id+".webp";
 const upload=await bucket.upload(path,image.data,{contentType:"image/webp",upsert:false});
 if(upload.error)throw upload.error;
 const registered=await client.rpc("yotion_customer_register_order_media",{p_token:token,p_id:id,p_category:category,p_filename:file.name.slice(0,250)||"photograph",p_width:image.info.width,p_height:image.info.height,p_size:image.data.length,p_ai:form.get("aiPermission")==="yes"});
 if(registered.error||registered.data!==id){
 const cleanup=await bucket.remove([path]);if(cleanup.error)console.error("Order photograph storage cleanup required",id);
 return json({error:category==="logo"?"Logo could not be saved. Please check whether a logo already exists and try again.":"Photograph could not be saved. Please try again."},409);
 }
 return json({ok:true,id},201);
 }catch{return json({error:"Photograph request could not be completed."},503);}
}
