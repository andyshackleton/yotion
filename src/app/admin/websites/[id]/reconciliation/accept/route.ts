import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../../lib/yotion-admin-auth";
import {isSameOriginPost} from "../../../../../../lib/yotion-admin-csrf";
import {loadCustomerReconciliation} from "../../../../../../lib/yotion-admin-customer-reconciliation";
import {db} from "../../../../../../lib/yotion-db";
export const dynamic="force-dynamic";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await isAdmin()||!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return new NextResponse("Not found",{status:404});
 const back=(result:string)=>{const url=new URL("/admin/websites/"+id+"/reconciliation",request.url);url.searchParams.set("result",result);return NextResponse.redirect(url,303);};
 try{
  const form=await request.formData();
  const fingerprint=form.get("fingerprint");
  if(form.get("confirm")!=="yes"||typeof fingerprint!=="string"||!/^[a-f0-9]{64}$/.test(fingerprint))return back("invalid");
  const result=await loadCustomerReconciliation(id);
  if(!result||!result.prepared||result.fingerprint!==fingerprint)return back("stale");
  const saved=result.kind==="outreach"
   ?await db().rpc("yotion_admin_accept_outreach_reconciliation",result.expected)
   :await db().rpc("yotion_admin_accept_customer_reconciliation",result.expected);
  if(saved.error)throw Error("Reconciliation persistence failed.");
  if(saved.data===true&&result.kind==="outreach")return NextResponse.redirect(new URL("/admin/websites/"+id+"/publishing",request.url),303);
  return back(saved.data===true?"accepted":"stale");
 }catch{console.error("Yotion reconciliation acceptance failed");return back("failed");}
}
