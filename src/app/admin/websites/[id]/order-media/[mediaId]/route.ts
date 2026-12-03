import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../../lib/yotion-admin-auth";
import {db} from "../../../../../../lib/yotion-db";
export const dynamic="force-dynamic";
export async function GET(_request:NextRequest,context:{params:Promise<{id:string;mediaId:string}>}){
 if(!await isAdmin())return new NextResponse("Not found",{status:404});
 const {id,mediaId}=await context.params;
 if(![id,mediaId].every(v=>/^[a-f0-9-]{36}$/i.test(v)))return new NextResponse("Not found",{status:404});
 const client=db(),{data,error}=await client.rpc("yotion_admin_website_order_media",{p_website_id:id});
 if(error||!Array.isArray(data)||!data.some(a=>a.id===mediaId&&a.storage_path==="orders/"+mediaId+".webp"))return new NextResponse("Not found",{status:404});
 const image=await client.storage.from("yotion-website-assets").download("orders/"+mediaId+".webp");
 if(image.error||!image.data)return new NextResponse("Not found",{status:404});
 return new NextResponse(await image.data.arrayBuffer(),{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
}
