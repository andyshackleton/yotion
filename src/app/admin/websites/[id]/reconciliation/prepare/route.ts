import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../../../../lib/yotion-admin-csrf";
import {loadCustomerReconciliation} from "../../../../../../lib/yotion-admin-customer-reconciliation";
import {generateWebsiteCopy} from "../../../../../../lib/yotion-website-copy-generation";
import {db} from "../../../../../../lib/yotion-db";
export const dynamic="force-dynamic";
export const maxDuration=120;
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin()||!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Not found",{status:404});
 const back=(result:string)=>NextResponse.redirect(new URL("/admin/websites/"+id+"/reconciliation?result="+result,request.url),303);
 try{
  const source=await loadCustomerReconciliation(id);
  if(!source)return back("stale");
  const copy=await generateWebsiteCopy(source.input);
  const current=await loadCustomerReconciliation(id);
  if(!current||current.sourceHash!==source.sourceHash)return back("stale");
  const saved=await db().from("yotion_reconciliation_copy").upsert({website_id:id,source_hash:source.sourceHash,copy});
  if(saved.error)throw Error("Proposal save failed");
  return back("prepared");
 }catch{return back("prepare-failed");}
}
