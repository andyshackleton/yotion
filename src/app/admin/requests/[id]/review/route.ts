import {NextRequest,NextResponse} from "next/server";
import {createHash} from "node:crypto";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../../../lib/yotion-admin-csrf";
import {db} from "../../../../../lib/yotion-db";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Invalid request",{status:400});
 const back=(ok:boolean)=>NextResponse.redirect(new URL("/admin/requests/"+id+(ok?"?saved=1":"?error=1"),request.url),303);
 try{
 const f=await request.formData(),action=f.get("action");
 if(action!=="checks"&&action!=="approve"&&action!=="withdraw")return back(false);
 const website=await db().rpc("yotion_admin_get_website_demo",{p_request_id:id});
 if(website.error||!website.data?.config)return back(false);
 const config=website.data.config;
 if(f.get("revision")!==createHash("sha256").update(JSON.stringify(config)).digest("hex"))return back(false);
 const review=await db().rpc("yotion_admin_get_demo_review",{p_request_id:id});
 if(review.error)return back(false);
 const checks=action==="checks"?Array.from({length:4},(_,i)=>f.has("check_"+i)):review.data?.checks;
 if(!Array.isArray(checks)||checks.length!==4)return back(false);
 const result=await db().rpc("yotion_admin_save_demo_review",{p_request_id:id,p_checks:checks,p_approve:action==="approve",p_expected_config:config});
 return back(!result.error&&result.data===true);
 }catch(e){console.error("Demo review update failed",e);return back(false)}
}
