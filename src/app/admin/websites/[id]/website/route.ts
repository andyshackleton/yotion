import {customerContent} from "../../../../../lib/yotion-illustrative-content";
import {customerBriefDrawer} from "../../../../../lib/yotion-admin-customer-brief";
import {assessImagePlacement} from "../../../../../lib/yotion-image-placements";
import {listSharedMedia} from "../../../../../lib/yotion-shared-media-repository";
import {sharedSchoolMediaOptions} from "../../../../../lib/yotion-shared-school-media";
import {listMedia} from "../../../../../lib/yotion-media-repository";
import {getWebsite} from "../../../../../lib/yotion-website-repository";
import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {db} from "../../../../../lib/yotion-db";
import {isWebsiteConfig,legacyHeroFollowUp,starterWebsiteConfig} from "../../../../../lib/yotion-website-config";
import {customerWorkspaceShell,websiteWorkspaceNavigation} from "../../../../../lib/yotion-admin-workspace";
export const dynamic="force-dynamic";
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
export async function GET(request:NextRequest,context:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await context.params;if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Invalid request",{status:400});
 const website=await getWebsite(id);
 if(!website)return new NextResponse("Not found",{status:404});
 const cfg=customerContent(isWebsiteConfig(website.config)?website.config:starterWebsiteConfig({schoolName:website.school_name,colour:website.theme,email:website.contact_email}),true),base="/admin/websites/"+id;
 const input=(name:string,label:string,value:unknown,max=250)=>'<label for="'+name+'">'+esc(label)+'</label><input id="'+name+'" name="'+name+'" maxlength="'+max+'" value="'+esc(value)+'">';
 const area=(name:string,label:string,value:unknown,max=1200)=>'<label for="'+name+'">'+esc(label)+'</label><textarea id="'+name+'" name="'+name+'" maxlength="'+max+'">'+esc(value)+'</textarea>';
 const client=db();
 const site={data:website};
 const photosResult=website.order_reference?await client.rpc("yotion_admin_website_order_media",{p_website_id:id}):null;
 const photos=Array.isArray(photosResult?.data)?photosResult.data:null;
 const briefResult=website.order_reference?await client.rpc("yotion_admin_paid_orders"):null;
 const briefOrder=briefResult?.data?.find((o:{order_reference:string})=>o.order_reference===website.order_reference);
 const brief=briefOrder?.submitted_at&&briefOrder.details&&typeof briefOrder.details==="object"?briefOrder.details:null;
 const media=(await listMedia(website.id)).filter(m=>m.publication_status==="approved");
 const persistentShared=(await listSharedMedia()).filter(a=>a.publication_status==="approved").map(a=>({url:"/api/shared-media/"+a.id,label:a.label,width:a.width,height:a.height}));
 const imagePicker=(name:string,label:string,current?:string)=>{
 const placement=name==="hero_image_url"?"hero":name==="instructor_photo_url"?"instructor":null;
 const items=media.filter(m=>!placement||assessImagePlacement(placement,m.width,m.height)==="suitable").map(m=>({url:"/api/website-media/"+m.id,label:m.alt_text||m.original_filename}));
 const shared=name==="logo_url"?[]:[...(placement==="hero"?sharedSchoolMediaOptions:[]),...persistentShared.filter(a=>!placement||assessImagePlacement(placement,a.width,a.height)==="suitable")];
 const options=(values:readonly {url:string;label:string}[])=>values.map(m=>'<option value="'+esc(m.url)+'"'+(m.url===current?' selected':'')+'>'+esc(m.label)+'</option>').join("");
 if(current&&!items.some(m=>m.url===current)&&!shared.some(m=>m.url===current))items.unshift({url:current,label:"Current image"});
 return '<label for="'+name+'">'+esc(label)+'</label><select style="display:block;width:100%;padding:12px;border:1px solid #c4d2cb;border-radius:9px" id="'+name+'" name="'+name+'"><option value="">'+(name==="logo_url"?"Use text-based school branding":"Use default template image")+'</option>'+(shared.length?'<optgroup label="Shared Yotion imagery">'+options(shared)+'</optgroup>':"")+(items.length?'<optgroup label="Website media">'+options(items)+'</optgroup>':"")+'</select><p class="muted"><a href="'+base+'/media" target="_blank" rel="noopener">Manage media library</a></p>';
 };
 const sections=[
 ["Homepage introduction","Your website’s first impression",input("display_name","Driving school display name",cfg.branding.schoolName,140)+imagePicker("hero_image_url","Hero photograph",cfg.hero.imageUrl)+imagePicker("logo_url","School logo",cfg.branding.logoUrl)+input("eyebrow","Label above the headline",cfg.hero.eyebrow,100)+input("headline","Main headline",cfg.hero.headline,180)+input("headline_accent","Highlighted headline",cfg.hero.headlineAccent,180)+area("intro","Hero introduction (leave a blank line between paragraphs)",cfg.hero.customIntro?cfg.hero.description:[cfg.hero.description,legacyHeroFollowUp].filter(Boolean).join("\n\n"),1800)+input("cta","Hero contact button label",cfg.hero.primaryCtaLabel,70)+input("assistant_cta","Ask the assistant button text (optional)",cfg.hero.assistantCtaLabel||"",140)],
 ["Lessons & prices","The lesson options shown under Know what to expect",input("lessons_heading","Section heading",cfg.lessons.heading,100)+area("lessons","One card per line: Title | Price | Description | Optional price note",cfg.lessons.items.map((x:{title:string;price?:string;description:string;priceNote?:string})=>[x.title,x.price||"",x.description,x.priceNote||""].join(" | ")).join("\n"),3500)],
 ["Where and when we teach","The coverage and schedule cards under Know what to expect",input("areas_heading","Section heading",cfg.teachingAreas.heading)+area("areas","One teaching area per line",cfg.teachingAreas.areas.join("\n"))+area("teaching_schedule","Teaching days and times",cfg.teachingAreas.schedule||"",600)+area("schedule_intro","Working hours introduction",cfg.teachingAreas.scheduleIntro||"",250)],
 ["Meet your instructor","Your customer's teaching profile",input("instructor_name","Instructor name",cfg.instructor.name||"",100)+input("instructor_heading","Section heading",cfg.instructor.heading)+imagePicker("instructor_photo_url","Instructor photograph",cfg.instructor.photoUrl)+area("biography","Biography",cfg.instructor.biography,1800)+input("profile_note_heading","Profile highlight heading",cfg.instructor.profileNoteHeading||"")+area("profile_note","Experience and qualifications",cfg.instructor.profileNote||"")],
 ["Learner stories","Example reviews are fictional and preview-only. Replace with genuine permitted learner feedback.",area("reviews_heading","Section heading (press Enter for a new line)",cfg.reviews.heading,180)+area("reviews","One per line: Review | Name | Card heading (e.g. FINDING CONFIDENCE) | Milestone (optional) | Pass date | Provenance (illustrative for example reviews)",cfg.reviews.items.map((x:{quote:string;attribution:string;theme?:string;milestone?:string;passDate?:string;illustrative?:boolean})=>[x.quote,x.attribution,x.theme||"",x.milestone||"",x.passDate||"",x.illustrative?"illustrative":""].join(" | ")).join("\n"),2500)],
 ["FAQs","Common learner questions",input("faq_heading","Section heading",cfg.faq.heading)+area("faq","One per line: Question | Answer",cfg.faq.items.map((x:{question:string;answer:string})=>[x.question,x.answer].join(" | ")).join("\n"),3500)],
 ["Contact us & social links","Paste full profile links. Supplied links appear in the website footer.",input("contact_heading","Section heading",cfg.contact.heading)+area("contact_intro","Contact introduction",cfg.contact.description,600)+input("response_time","Expected response time (optional)",cfg.contact.responseTime||"",160)+input("contact_email","Contact email",cfg.contact.email)+input("facebook_url","Facebook profile URL",cfg.contact.socials?.facebook,1500)+input("instagram_url","Instagram profile URL",cfg.contact.socials?.instagram,1500)+input("youtube_url","YouTube channel URL",cfg.contact.socials?.youtube,1500)+input("tiktok_url","TikTok profile URL",cfg.contact.socials?.tiktok,1500)+input("x_url","X profile URL",cfg.contact.socials?.x,1500)],
 ["Footer & search","Short footer description and search engine metadata",area("footer_description","Footer description",cfg.footer?.description||"",120)+input("seo_title","SEO page title",cfg.seo?.title||"",70)+area("seo_description","SEO description",cfg.seo?.description||"",160)]
 ] as const;
 const menu=sections.map(([name],i)=>'<option value="'+i+'">'+esc(name)+'</option>').join("");
 const panels=sections.map(([name,description,fields],i)=>'<section class="edit-panel" data-panel="'+i+'" '+(i?"hidden":"")+'><h2>'+esc(name)+'</h2><p class="muted">'+esc(description)+'</p>'+fields+'</section>').join("");
 const msg=request.nextUrl.searchParams.get("config");
 const preview=`<aside class="studio-preview"><header><h3>Live preview</h3>
   <p id="preview-status" role="status">Shows your edits before saving.</p></header>
   <iframe id="website-preview" title="Website preview" src="${base}/preview" sandbox="allow-same-origin allow-scripts"></iframe></aside>`;
 const studioScript=`<script>
   (() => {
     const form = document.getElementById("website-form");
     const frame = document.getElementById("website-preview");
     const status = document.getElementById("preview-status");
     const sections = ["", "lessons", "teaching-schedule", "instructor", "stories", "questions", "enquire", "home"];
     let timer, controller, currentSection = 0;
     const requestId = ${JSON.stringify(id)};
     const origin = location.origin;
     let ready = false, latestConfig = null;
     const send = (type, payload) => frame.contentWindow?.postMessage({type,requestId,...payload},origin);
     window.addEventListener("message",event=>{
       if(event.origin!==origin||event.source!==frame.contentWindow||event.data?.requestId!==requestId||event.data?.type!=="yotion:preview-ready")return;
       ready=true;
       if(latestConfig)send("yotion:preview-config",{config:latestConfig});
       send("yotion:preview-section",{section:sections[currentSection]||"home"});
     });
     document.getElementById("website-section").addEventListener("change", (event) => {
       currentSection = Number(event.target.value);
       if(ready)send("yotion:preview-section",{section:sections[currentSection]||"home"});
     });
     form.addEventListener("input", () => {
       clearTimeout(timer);
       controller?.abort();
       status.textContent = "Updating preview…";
       timer = setTimeout(async () => {
         const current = new AbortController();
         controller = current;
         try {
           const response = await fetch("${base}/config?return=preview", {
             method: "POST", body: new FormData(form), signal: current.signal,
           });
           if (!response.ok || response.redirected) throw new Error("Preview unavailable");
             const config=await response.json();
             if(current.signal.aborted)return;
             latestConfig=config;
             if(ready)send("yotion:preview-config",{config});
             status.textContent=ready?"Preview updated · unsaved changes":"Waiting for preview…";

         } catch (error) {
           if (!current.signal.aborted) status.textContent = "Preview couldn’t update. Check the edited fields.";
         }
       }, 350);
     });
   })();
 </script>`;
 const aiControls=website.status==="draft"&&(website.order_reference||website.request_id)?'<button type="button" class="button" id="prepare-copy">✦ Prepare website with AI</button>':"";
 const aiDialog=aiControls?'<style>.copy-dialog{width:min(480px,calc(100vw - 32px));border:1px solid var(--line);border-radius:14px;padding:24px;color:var(--ink);background:white}.copy-dialog::backdrop{background:#172e2b66}.copy-dialog h2{margin:0 0 10px;font-size:20px}.copy-dialog p{font-size:14px;line-height:1.6}.copy-dialog .editor-actions{justify-content:flex-end;margin-top:18px}.copy-dialog button{cursor:pointer;font:inherit}.copy-dialog .secondary{background:white;color:var(--brand);border:1px solid var(--line)}.copy-dialog [hidden]{display:none!important}.metadata-spinner{display:inline-block;width:13px;height:13px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:metadata-spin .8s linear infinite;vertical-align:middle;margin-right:6px}@keyframes metadata-spin{to{transform:rotate(360deg)}}.copy-dialog button:disabled{opacity:.7;cursor:wait}</style><dialog id="copy-dialog" class="copy-dialog" aria-labelledby="copy-title"><h2 id="copy-title">Prepare website with AI</h2><p id="copy-description">Generate replacement editorial copy from the customer brief. Prices, contact details, branding and media remain unchanged. Nothing is saved until you select Save website content.</p><p id="prepare-status" role="status" hidden></p><div class="editor-actions"><button type="button" class="button secondary" id="copy-cancel">Cancel</button><button type="button" class="button" id="copy-start">Prepare content</button></div></dialog>':"";
 const aiScript=`<script>(()=>{const button=document.getElementById("prepare-copy");if(!button)return;const form=document.getElementById("website-form"),status=document.getElementById("prepare-status");const dialog=document.getElementById("copy-dialog"),startButton=document.getElementById("copy-start"),cancel=document.getElementById("copy-cancel"),description=document.getElementById("copy-description");let running=false;button.addEventListener("click",()=>{status.hidden=true;description.hidden=false;startButton.hidden=false;cancel.textContent="Cancel";dialog.showModal();});cancel.addEventListener("click",()=>dialog.close());dialog.addEventListener("cancel",e=>{if(running)e.preventDefault();});let revision=0;form.addEventListener("input",()=>revision++);startButton.addEventListener("click",async()=>{if(running)return;running=true;const start=revision;button.disabled=true;startButton.disabled=true;cancel.disabled=true;description.hidden=true;status.hidden=false;status.innerHTML='<span class="metadata-spinner" aria-hidden="true"></span> Preparing website copy… Please wait.';try{const response=await fetch("${base}/prepare-copy",{method:"POST"});const result=await response.json();if(!response.ok)throw Error(result.message||"Preparation failed.");if(revision!==start){status.textContent="The editor changed during preparation. Your edits have been preserved. Run preparation again when ready.";return;}const copy=result.copy;const mapping={headline:"heroHeadline",headline_accent:"heroAccent",intro:"heroDescription",lessons_heading:"lessonsHeading",instructor_heading:"instructorHeading",biography:"instructorBiography",profile_note_heading:"profileNoteHeading",profile_note:"profileNote",schedule_intro:"scheduleIntro",footer_description:"footerDescription",seo_title:"seoTitle",seo_description:"seoDescription",reviews_heading:"reviewsHeading",contact_heading:"contactHeading",contact_intro:"contactDescription"};for(const [field,key] of Object.entries(mapping)){const control=form.elements.namedItem(field);if(control&&typeof copy[key]==="string"&&(copy[key]||field==="headline_accent"||field==="profile_note_heading"||field==="profile_note"||field==="schedule_intro"))control.value=copy[key];}const lessonControl=form.elements.namedItem("lessons");if(lessonControl){lessonControl.value=lessonControl.value.split(/\\r?\\n/).map(line=>{const parts=line.split("|");const title=(parts[0]||"").trim().toLowerCase();const generated=/^manual(?: driving)? lessons?$/.test(title)?copy.manualLessonDescription:/^automatic(?: driving)? lessons?$/.test(title)?copy.automaticLessonDescription:"";if(!generated||parts.length<3||parts.length>4)return line;parts[2]=" "+generated+" ";return parts.join("|");}).join("\\n");}form.dispatchEvent(new Event("input",{bubbles:true}));status.textContent="Proposed copy is ready. Review the sections and live preview, then save if satisfied.";}catch(error){status.textContent=error.message||"Preparation failed. Existing content is unchanged.";}finally{running=false;button.disabled=false;startButton.disabled=false;startButton.hidden=true;cancel.disabled=false;cancel.textContent="Close";}});})();</script>`;
 const body='<style>.website-grid{display:grid;grid-template-columns:240px minmax(0,1fr);gap:22px}.section-menu{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px;align-self:start;position:sticky;top:16px}.section-link{display:block;width:100%;text-align:left;padding:13px 15px;border:0;border-radius:9px;background:transparent;color:var(--ink);font:inherit;cursor:pointer}.section-link[aria-current=true]{background:#e8f2ec;color:var(--brand);font-weight:750}.edit-panel{background:white;border:1px solid var(--line);border-radius:14px;padding:28px}.edit-panel[hidden]{display:none}.edit-panel h2{margin:0}.edit-panel label{display:block;margin:22px 0 7px;font-weight:650}.edit-panel input,.edit-panel textarea{display:block;width:100%;border:1px solid #c4d2cb;border-radius:9px;padding:12px;font:inherit;color:var(--ink)}.edit-panel textarea{min-height:105px;resize:vertical}.save-bar{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-top:20px;padding:18px 0;background:#f7f9f8;position:sticky;bottom:0}.save-bar button{background:var(--brand);color:white;border:0;border-radius:9px;padding:12px 20px;font:inherit;font-weight:700;cursor:pointer}.editor-actions{display:flex;gap:.6rem;flex-wrap:wrap}.studio-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;align-items:start}.studio-grid .website-grid{grid-template-columns:1fr;gap:1rem}.studio-grid .section-menu{position:static;display:flex;overflow-x:auto;gap:.25rem}.studio-grid .section-link{width:auto;white-space:nowrap}.studio-grid .edit-panel{padding:1.25rem}.studio-grid .save-bar{position:static;flex-wrap:wrap}.studio-preview{position:sticky;top:calc(var(--admin-header-height) + 1rem);min-width:0;overflow:hidden;border:1px solid var(--line);border-radius:14px;background:white}.studio-preview header{padding:.75rem 1rem;border-bottom:1px solid var(--line)}.studio-preview :is(h3,p){margin:0}.studio-preview p{color:var(--muted);font-size:.875rem}.studio-preview iframe{display:block;width:100%;height:max(24rem,calc(100dvh - 10rem));border:0}@media(max-width:900px){.studio-grid{grid-template-columns:1fr}.studio-preview{position:static}}.message{padding:13px;background:#e7f2e9;border-radius:9px;margin-bottom:18px}@media(max-width:750px){.website-grid{grid-template-columns:1fr}.section-menu{position:static;display:flex;overflow-x:auto;gap:5px}.section-link{width:auto;white-space:nowrap}.edit-panel{padding:20px}}.studio-grid .section-menu{display:grid;gap:6px;padding:12px;overflow:visible}.section-menu label{font-size:12px;color:var(--muted);font-weight:600}.section-menu select{width:100%;padding:9px 12px}.studio-grid .edit-panel{padding:16px}.edit-panel h2{font-size:18px}.edit-panel label{margin:14px 0 5px}.edit-panel input,.edit-panel textarea{padding:9px 10px}.studio-preview header{padding:10px 14px}.studio-preview h3{font-size:15px}.studio-preview iframe{height:max(24rem,calc(100dvh - 13rem))}.studio-grid .save-bar{background:transparent;padding:10px 0;margin-top:8px}</style><div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap"><div><h2 style="margin:0">Website content</h2><p class="muted">Edit one section at a time. Changes are saved together.</p></div><div class="editor-actions">'+(website.order_reference?'<button type="button" class="button" id="brief-open">View customer brief</button>':"")+'<a class="button" href="'+base+'/preview" target="_blank" rel="noopener noreferrer">Preview website</a>'+aiControls+'</div></div>'+(msg?'<p class="message" role="status">'+(msg==="saved"?"Website content saved. Review the preview before publishing.":"Unable to save. Please check the required fields.")+'</p>':"") +aiDialog+'<div class="studio-grid">'+'<form method="post" action="'+base+'/config?return='+'website'+'" id="website-form"><div class="website-grid"><div class="section-menu"><label for="website-section">Website section</label><select id="website-section">'+menu+'</select></div><div>'+panels+'<div class="save-bar"><span class="muted" id="save-note">Changes are not saved until you select Save.</span><button type="submit">Save website content</button></div></div></div></form>'+preview+'</div>'+'<script>(function(){const selector=document.getElementById("website-section"),panels=[...document.querySelectorAll("[data-panel]")];selector.addEventListener("change",()=>{panels.forEach(p=>p.hidden=p.dataset.panel!==selector.value)});document.getElementById("website-form").addEventListener("input",()=>document.getElementById("save-note").textContent="Unsaved changes");})();</script>'+studioScript+aiScript+(website.order_reference?customerBriefDrawer(brief,id,photos):"");
 return new NextResponse(customerWorkspaceShell({id,school:String(website.school_name),active:"website",navigation:websiteWorkspaceNavigation(id,website.request_id,website.order_reference,website.order_test),status:String(website.status),body}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Frame-Options":"DENY"}});
}
