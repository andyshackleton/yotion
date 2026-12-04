import {isSameOriginPost} from "../../../../../lib/yotion-admin-csrf";
import {parseDemoLink,previewDemoLink} from "../../../../../lib/yotion-demo-url";
import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {createHmac} from "node:crypto";
import {db,hashToken} from "../../../../../lib/yotion-db";
export const dynamic="force-dynamic";
const redirect=(request:NextRequest,id:string,result:string)=>NextResponse.redirect(new URL("/admin/requests/"+id+"?send="+result,request.url),303);
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url),303);
 const origin=request.headers.get("origin");
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 const {id}=await context.params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Invalid request",{status:400});
 const form=await request.formData();
 const resend=form.get("confirm")==="resend",attempt=String(form.get("attempt")||"");
 if(resend&&!/^[a-f0-9-]{36}$/i.test(attempt))return redirect(request,id,"invalid");
 if(!resend&&form.get("confirm")!=="send")return redirect(request,id,"invalid");
 try{
  const {data,error}=await db().rpc("yotion_admin_get_demo_request",{p_id:id});
  if(error)throw error;
  const record=data?.request;
  if(!record||!(resend?record.status==="sent":["received","reviewing","preparing","ready"].includes(record.status)))return redirect(request,id,"notready");
  const review=await db().rpc("yotion_admin_get_demo_review",{p_request_id:id});
  if(review.error||review.data?.approved!==true)return redirect(request,id,"notready");
  const email=String(record.email||"").trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return redirect(request,id,"invalid");
  const raw=String(record.demo_url||"");
  if(!parseDemoLink(raw))return redirect(request,id,"invalid");
  const destination=previewDemoLink(raw);
  if(!destination)return redirect(request,id,"invalid");
  if(!resend){const prepared=await db().rpc("yotion_prepare_approved_demo_delivery",{p_request_id:id});
  if(prepared.error||prepared.data!==true)return redirect(request,id,"notready");}
  // Do not send links to unimplemented demonstrations.
  const probe=await fetch(destination,{method:"GET",redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(8000)});
  if(!probe.ok||!(probe.headers.get("content-type")||"").includes("text/html"))return redirect(request,id,"unavailable");
  const page=await probe.text();
  if(!page.includes('name="yotion-demo-ready" content="true"'))return redirect(request,id,"unavailable");
  const apiKey=process.env.RESEND_API_KEY,from=process.env.YOTION_FROM_EMAIL;
  if(!apiKey||!from)throw Error("Email configuration missing");
  const school=String(record.school||"your driving school");
  const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
  const latestReview=await db().rpc("yotion_admin_get_demo_review",{p_request_id:id});
  if(latestReview.error||latestReview.data?.approved!==true)return redirect(request,id,"notready");
  const secret=process.env.YOTION_SUPABASE_SECRET_KEY;
  if(!secret)throw Error("Progress token configuration missing");
  // Stable across retries so the email idempotency key and body remain consistent.
  const deliveryKey=resend?id+"-"+attempt:id;
  const token=createHmac("sha256",secret).update("yotion:delivery-progress:v1:"+deliveryKey).digest("base64url");
  const issued=await db().rpc("yotion_issue_delivery_progress_token",{p_request_id:id,p_token_hash:hashToken(token)});
  if(issued.error||issued.data!==true)return redirect(request,id,"failed");
  const progress="https://yotion.co.uk/demo/progress?token="+encodeURIComponent(token);
  const sent=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json","Idempotency-Key":"yotion-demo-progress-v1-"+deliveryKey},body:JSON.stringify({from,to:[email],subject:"Your personalised Yotion demonstration is ready",html:"<p>Hello "+escape(String(record.name||""))+",</p><p>Your personalised demonstration for <strong>"+escape(school)+"</strong> is ready to explore.</p><p>We've created a professional online presence using the information you supplied, so you can see how your driving school could look to prospective learners.</p><p><a href=\""+escape(progress)+"\">View your demonstration and next steps</a></p><p>From your private page, you can explore your demonstration and review the next steps.</p><p>If you have any questions, would like to discuss changes or need more time, simply reply to this email.</p><p>There's no obligation to proceed.</p><p>Yotion</p>"})});
  if(!sent.ok){console.error("Yotion demo email failed",sent.status);return redirect(request,id,"failed")}
  const result=await db().rpc("yotion_admin_update_demo_request",{p_id:id,p_status:"sent",p_note:(resend?"Personalised demonstration email resent to ":"Personalised demonstration email sent to ")+email,p_demo_url:raw});
  if(result.error||result.data!==true){console.error("Yotion demo email delivered but status recording failed",result.error);return redirect(request,id,"recordfailed")}
  return redirect(request,id,"success");
 }catch(e){console.error("Yotion demo sending error",e);return redirect(request,id,"failed")}
}
