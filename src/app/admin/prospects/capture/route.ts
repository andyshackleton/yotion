import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../../lib/yotion-admin-csrf";
import { adminShell } from "../../../../lib/yotion-admin-shell";
import { outreachHtml } from "../../../../lib/yotion-outreach-admin";
import { escapeOrderHtml as esc } from "../../../../lib/yotion-order-progress";
import { prospectUrl, saveProspects, type Prospect } from "../../../../lib/yotion-prospect-directory";
export const dynamic = "force-dynamic";
const path="/admin/prospects/capture";
const fields=[["school","Business name",120],["locality","Town or city",80],["source","Public business source URL",1000],["website","Business website",1000],["profile","Public business profile",1000],["phone","Published business telephone",35],["email","Published business email",254],["address","Published business correspondence address",220]] as const;
type Values=Record<string,string>;
function render(values:Values={},error="",status=200){
 return outreachHtml(adminShell({title:"Capture business",section:"prospects",script:`
 const draft=new URLSearchParams(location.hash.slice(1));
 for(const [name,max] of [["school",120],["locality",80]]){
 const input=document.querySelector('input[name="'+name+'"]');
 if(input&&!input.value&&draft.has(name))input.value=(draft.get(name)||"").slice(0,max);
 }
 if(location.hash)history.replaceState(null,"",location.pathname+location.search);
 `,styles:`
 .capture{max-width:44rem;margin:auto}.capture form{background:white;border:1px solid var(--yotion-line);border-radius:12px;padding:1.25rem;display:grid;gap:1rem}.capture label{display:grid;gap:.3rem;font-weight:600}.capture input:not([type=checkbox]){padding:.65rem;width:100%;min-height:42px}.capture button{justify-self:start;padding:.6rem 1rem}.capture .confirmation{display:flex;align-items:start;gap:.6rem}
 `,body:`<section class="capture"><a href="/admin/prospects">Back to Prospects</a><h1>Capture business</h1><p>Review information from a permitted public business source. Do not include private addresses or personal profiles.</p>${error?`<p role="alert">${esc(error)}</p>`:""}<form method="post" action="${path}">${fields.map(([name,label,max])=>`<label>${label}<input name="${name}" maxlength="${max}" value="${esc(values[name]??"")}" ${["school","locality","source"].includes(name)?"required":""} ${["source","website","profile"].includes(name)?'type="url"':name==="email"?'type="email"':""}></label>`).join("")}<label class="confirmation"><input type="checkbox" name="confirmed" value="1" required> I checked that the information is published for business use and may be retained from this source.</label><button class="button" type="submit">Save business</button></form></section>`}),status);
}
export async function GET(request:NextRequest){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 // Prefill only the public source URL; never put contact details in the URL.
 return render({source:prospectUrl(request.nextUrl.searchParams.get("source"))??""});
}
export async function POST(request:NextRequest){
 if(!await isAdmin())return new NextResponse("Sign in required",{status:401});
 if(!isSameOriginPost(request))return new NextResponse("Forbidden",{status:403});
 if(!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded"))return new NextResponse("Unsupported content type",{status:415});
 const raw=await request.text();if(raw.length>16000)return new NextResponse("Request too large",{status:413});
 const form=new URLSearchParams(raw);
 const v:Values={};for(const [name,,max] of fields){const value=(form.get(name)??"").trim();if(value.length>max)return render(v,"A field exceeds its maximum length.",422);v[name]=value;}
 const source=prospectUrl(v.source),website=prospectUrl(v.website),profile=prospectUrl(v.profile);
 if(!v.school||!v.locality||!source||form.get("confirmed")!=="1"||(v.website&&!website)||(v.profile&&!profile))return render(v,"Check the required details, URLs and confirmation.",422);
 if(v.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)||v.phone&&!/^\+?[\d ().-]{7,35}$/.test(v.phone))return render(v,"Check the email or telephone format.",422);
 const prospect:Prospect={school:v.school,locality:v.locality,searchArea:v.locality,websiteStatus:website?"has-website":"unknown",website,profile,sources:[...new Set([source,website,profile].filter((s):s is string=>!!s))],phone:v.phone||undefined,phoneSource:v.phone?source:undefined,email:v.email||undefined,emailSource:v.email?source:undefined,businessAddress:v.address||undefined,addressSource:v.address?source:undefined};
 try{await saveProspects([prospect]);const url=new URL("/admin/prospects",request.url);url.searchParams.set("q",v.school.slice(0,80));return NextResponse.redirect(url,303);}catch{return render(v,"Business could not be saved. Try again.",503);}
}
