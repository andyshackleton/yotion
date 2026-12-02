import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../lib/yotion-admin-auth";
import {adminShell} from "../../../lib/yotion-admin-shell";
import {sharedSchoolMediaOptions} from "../../../lib/yotion-shared-school-media";
export const dynamic="force-dynamic";
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
export async function GET(request:NextRequest){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const cards=sharedSchoolMediaOptions.map(asset=>`<article class="shared-card"><img src="${esc(asset.url)}" alt="${esc(asset.alt)}"><div><h2>${esc(asset.label)}</h2><p>Template placements: ${esc(asset.roles.join(", "))}</p><p>Illustrative · Available to all websites</p><small>Asset ID: ${esc(asset.id)}</small></div></article>`).join("");
 return new NextResponse(adminShell({title:"Shared media",section:"shared-media",body:`<h1>Shared media library</h1><p>Reusable Yotion template imagery. Select these assets in Website content. Customer uploads remain in their private website media libraries.</p><p>Managed with the template source. ${sharedSchoolMediaOptions.length} available asset(s).</p><div class="shared-grid">${cards}</div>`,styles:".shared-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,340px));gap:16px}.shared-card{background:white;border:1px solid #dce6dd;border-radius:12px;overflow:hidden}.shared-card img{width:100%;height:200px;object-fit:contain;background:#f4f6f5;display:block}.shared-card>div{padding:16px}.shared-card h2{font-size:16px;margin:0}.shared-card p,.shared-card small{color:#52665b}"}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Frame-Options":"DENY"}});
}
