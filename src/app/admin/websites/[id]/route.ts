import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../lib/yotion-admin-auth";
import {getWebsite} from "../../../../lib/yotion-website-repository";
import {customerWorkspaceShell,websiteWorkspaceNavigation} from "../../../../lib/yotion-admin-workspace";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return new NextResponse("Not found",{status:404});
 const site=await getWebsite(id);
 if(!site)return new NextResponse("Not found",{status:404});
 const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
 const base="/admin/websites/"+id;
 const body='<section class="panel"><h2>Website overview</h2><dl class="meta"><dt>Website ID</dt><dd>'+esc(id)+'</dd><dt>School</dt><dd>'+esc(site.school_name)+'</dd><dt>Status</dt><dd>'+esc(site.status)+'</dd><dt>Brand colour</dt><dd>'+esc(site.theme)+'</dd></dl></section>';
 return new NextResponse(customerWorkspaceShell({id,school:site.school_name,active:"overview",status:site.status,navigation:websiteWorkspaceNavigation(id,site.request_id,site.order_reference,site.order_test),body}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"}});
}
