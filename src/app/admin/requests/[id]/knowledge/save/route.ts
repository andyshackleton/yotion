import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../../lib/yotion-admin-auth";
import {db} from "../../../../../../lib/yotion-db";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest,context:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await context.params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Invalid request",{status:400});
 const demo=await db().rpc("yotion_admin_get_website_demo",{p_request_id:id});
 if(demo.error)return new NextResponse("Unable to load website",{status:500});
 return NextResponse.redirect(new URL(demo.data?.id?"/admin/websites/"+encodeURIComponent(String(demo.data.id))+"/knowledge":"/admin/requests/"+id+"/workspace",request.url),303);
}
