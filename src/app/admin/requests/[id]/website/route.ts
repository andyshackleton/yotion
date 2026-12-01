import {renderDrivingSchoolWebsite} from "../../../../../lib/yotion-driving-school-template";
import {NextRequest,NextResponse} from "next/server";
import {isAdmin} from "../../../../../lib/yotion-admin-auth";
import {db} from "../../../../../lib/yotion-db";
import {isWebsiteConfig,legacyHeroFollowUp} from "../../../../../lib/yotion-website-config";
import {customerWorkspaceShell} from "../../../../../lib/yotion-admin-workspace";
export const dynamic="force-dynamic";
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
export async function GET(request:NextRequest,context:{params:Promise<{id:string}>}){
 if(!await isAdmin())return NextResponse.redirect(new URL("/admin/login",request.url));
 const {id}=await context.params;if(!/^[0-9a-f-]{36}$/i.test(id))return new NextResponse("Invalid request",{status:400});
 const [demo,req]=await Promise.all([db().rpc("yotion_admin_get_website_demo",{p_request_id:id}),db().rpc("yotion_admin_get_demo_request",{p_id:id})]);
 if(demo.error||req.error)return new NextResponse("Unable to load website",{status:500});
 if(!demo.data||!req.data?.request||!isWebsiteConfig(demo.data.config))return NextResponse.redirect(new URL("/admin/requests/"+id,request.url));
 const cfg=demo.data.config,base="/admin/requests/"+id;
 const input=(name:string,label:string,value:unknown,max=250)=>'<label for="'+name+'">'+esc(label)+'</label><input id="'+name+'" name="'+name+'" maxlength="'+max+'" value="'+esc(value)+'">';
 const area=(name:string,label:string,value:unknown,max=1200)=>'<label for="'+name+'">'+esc(label)+'</label><textarea id="'+name+'" name="'+name+'" maxlength="'+max+'">'+esc(value)+'</textarea>';
 const client=db();
 const site=await client.schema("yotion").from("website_demos").select("id").eq("request_id",id).maybeSingle();
 const media=site.data?await client.schema("yotion").from("website_media").select("id,original_filename,alt_text").eq("website_id",site.data.id).eq("publication_status","approved").order("created_at",{ascending:false}):null;
 const imagePicker=(name:string,label:string,current?:string)=>{
 const items=(media?.data||[]).map(m=>({url:"/api/website-media/"+m.id,label:m.alt_text||m.original_filename}));
 if(current&&!items.some(m=>m.url===current))items.unshift({url:current,label:"Current image"});
 return '<label for="'+name+'">'+esc(label)+'</label><select style="display:block;width:100%;padding:12px;border:1px solid #c4d2cb;border-radius:9px" id="'+name+'" name="'+name+'"><option value="">No assigned image</option>'+items.map(m=>'<option value="'+esc(m.url)+'"'+(m.url===current?' selected':'')+'>'+esc(m.label)+'</option>').join("")+'</select><p class="muted"><a href="'+base+'/media" target="_blank" rel="noopener">Manage media library</a></p>';
 };
 const sections=[
 ["Homepage introduction","Your website’s first impression",input("display_name","Driving school display name",cfg.branding.schoolName,140)+imagePicker("hero_image_url","Hero photograph",cfg.hero.imageUrl)+imagePicker("logo_url","School logo",cfg.branding.logoUrl)+input("eyebrow","Label above the headline",cfg.hero.eyebrow,100)+input("headline","Main headline",cfg.hero.headline,180)+input("headline_accent","Highlighted headline",cfg.hero.headlineAccent,180)+area("intro","Hero introduction (leave a blank line between paragraphs)",cfg.hero.customIntro?cfg.hero.description:[cfg.hero.description,legacyHeroFollowUp].filter(Boolean).join("\n\n"),1800)+input("cta","Hero contact button label",cfg.hero.primaryCtaLabel,70)+input("assistant_cta","Ask the assistant button text (optional)",cfg.hero.assistantCtaLabel||"",140)],
 ["Lessons & prices","The lesson options shown under Know what to expect",input("lessons_heading","Label above the heading",cfg.lessons.heading,100)+area("lessons_intro","Main section heading",cfg.lessons.intro)+area("lessons","One card per line: Title | Price | Description",cfg.lessons.items.map((x:{title:string;price?:string;description:string})=>[x.title,x.price||"",x.description].join(" | ")).join("\n"),3500)],
 ["Where and when we teach","The coverage and schedule cards under Know what to expect",input("areas_heading","Section heading",cfg.teachingAreas.heading)+area("areas","One teaching area per line",cfg.teachingAreas.areas.join("\n"))+area("teaching_schedule","Teaching days and times",cfg.teachingAreas.schedule||"",600)],
 ["Meet your instructor","Your customer's teaching profile",input("instructor_name","Instructor name",cfg.instructor.name||"",100)+input("instructor_heading","Section heading",cfg.instructor.heading)+imagePicker("instructor_photo_url","Instructor photograph",cfg.instructor.photoUrl)+area("biography","Biography",cfg.instructor.biography,1800)+input("profile_note_heading","Profile highlight heading",cfg.instructor.profileNoteHeading||"")+area("profile_note","Experience and qualifications",cfg.instructor.profileNote||"")],
 ["Learner stories","Add genuine testimonials from learners who passed with this instructor",area("reviews_heading","Section heading (press Enter for a new line)",cfg.reviews.heading,180)+area("reviews","One per line: Review | Name | Card heading (e.g. FINDING CONFIDENCE) | Milestone (optional) | Pass date (e.g. November 2026)",cfg.reviews.items.map((x:{quote:string;attribution:string;theme?:string;milestone?:string;passDate?:string})=>[x.quote,x.attribution,x.theme||"",x.milestone||"",x.passDate||""].join(" | ")).join("\n"),2500)],
 ["FAQs","Common learner questions",input("faq_heading","Section heading",cfg.faq.heading)+area("faq","One per line: Question | Answer",cfg.faq.items.map((x:{question:string;answer:string})=>[x.question,x.answer].join(" | ")).join("\n"),3500)],
 ["Contact us & social links","Paste full profile links. Supplied links appear in the website footer.",input("contact_heading","Section heading",cfg.contact.heading)+area("contact_intro","Contact introduction",cfg.contact.description,600)+input("response_time","Expected response time (optional)",cfg.contact.responseTime||"",160)+input("contact_email","Contact email",cfg.contact.email)+input("facebook_url","Facebook profile URL",cfg.contact.socials?.facebook,1500)+input("instagram_url","Instagram profile URL",cfg.contact.socials?.instagram,1500)+input("youtube_url","YouTube channel URL",cfg.contact.socials?.youtube,1500)+input("tiktok_url","TikTok profile URL",cfg.contact.socials?.tiktok,1500)+input("x_url","X profile URL",cfg.contact.socials?.x,1500)]
 ] as const;
 const menu=sections.map(([name],i)=>'<button type="button" class="section-link" data-section="'+i+'" aria-current="'+(i===0?"true":"false")+'">'+esc(name)+'</button>').join("");
 const panels=sections.map(([name,description,fields],i)=>'<section class="edit-panel" data-panel="'+i+'" '+(i?"hidden":"")+'><h2>'+esc(name)+'</h2><p class="muted">'+esc(description)+'</p>'+fields+'</section>').join("");
 const msg=request.nextUrl.searchParams.get("config");
 const componentStudio=request.nextUrl.searchParams.get("view")==="studio-v2";
 const studio=componentStudio||request.nextUrl.searchParams.get("view")==="studio";
 const preview=studio ? `<aside class="studio-preview"><header><h3>Live preview</h3>
   <p id="preview-status" role="status">Shows your edits before saving.</p></header>
   <iframe id="website-preview" title="Website preview" ${componentStudio?`src="${base}/preview-v2" sandbox="allow-same-origin allow-scripts"`:`sandbox="allow-same-origin" srcdoc="${esc(renderDrivingSchoolWebsite(cfg,{published:false}))}"`}></iframe></aside>` : "";
 const studioScript=studio ? `<script>
   (() => {
     const form = document.getElementById("website-form");
     const frame = document.getElementById("website-preview");
     const status = document.getElementById("preview-status");
     const sections = ["", "lessons", "teaching-schedule", "instructor", "stories", "questions", "enquire"];
     let timer, controller, currentSection = 0;
     const component = ${componentStudio};
     const requestId = ${JSON.stringify(id)};
     const origin = location.origin;
     let ready = false, latestConfig = null;
     const send = (type, payload) => frame.contentWindow?.postMessage({type,requestId,...payload},origin);
     window.addEventListener("message",event=>{
       if(!component||event.origin!==origin||event.source!==frame.contentWindow||event.data?.requestId!==requestId||event.data?.type!=="yotion:preview-ready")return;
       ready=true;
       if(latestConfig)send("yotion:preview-config",{config:latestConfig});
       send("yotion:preview-section",{section:sections[currentSection]||"home"});
     });
     document.querySelector(".section-menu").addEventListener("click", (event) => {
       const button = event.target.closest("[data-section]");
       if (!button) return;
       currentSection = Number(button.dataset.section);
       if(component){if(ready)send("yotion:preview-section",{section:sections[currentSection]||"home"});return;}
       const target = frame.contentDocument?.getElementById(sections[currentSection]);
       if (target) frame.contentWindow.scrollTo(0, frame.contentWindow.scrollY + target.getBoundingClientRect().top - 20);
       else if (!currentSection) frame.contentWindow.scrollTo(0, 0);
     });
     form.addEventListener("input", () => {
       clearTimeout(timer);
       controller?.abort();
       status.textContent = "Updating preview…";
       timer = setTimeout(async () => {
         const current = new AbortController();
         controller = current;
         try {
           const response = await fetch("${base}/config?return=${componentStudio?"preview-v2":"preview"}", {
             method: "POST", body: new FormData(form), signal: current.signal,
           });
           if (!response.ok || response.redirected) throw new Error("Preview unavailable");
           if(component){
             const config=await response.json();
             if(current.signal.aborted)return;
             latestConfig=config;
             if(ready)send("yotion:preview-config",{config});
             status.textContent=ready?"Preview updated · unsaved changes":"Waiting for preview…";
             return;
           }
           const html = await response.text();
           if (current.signal.aborted) return;
           const offset = frame.contentWindow.scrollY;
           frame.addEventListener("load", () => frame.contentWindow.scrollTo(0, offset), {once:true});
           frame.srcdoc = html;
           status.textContent = "Preview updated · unsaved changes";
         } catch (error) {
           if (!current.signal.aborted) status.textContent = "Preview couldn’t update. Check the edited fields.";
         }
       }, 350);
     });
   })();
 </script>` : "";
 const body='<style>.website-grid{display:grid;grid-template-columns:240px minmax(0,1fr);gap:22px}.section-menu{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px;align-self:start;position:sticky;top:16px}.section-link{display:block;width:100%;text-align:left;padding:13px 15px;border:0;border-radius:9px;background:transparent;color:var(--ink);font:inherit;cursor:pointer}.section-link[aria-current=true]{background:#e8f2ec;color:var(--brand);font-weight:750}.edit-panel{background:white;border:1px solid var(--line);border-radius:14px;padding:28px}.edit-panel[hidden]{display:none}.edit-panel h2{margin:0}.edit-panel label{display:block;margin:22px 0 7px;font-weight:650}.edit-panel input,.edit-panel textarea{display:block;width:100%;border:1px solid #c4d2cb;border-radius:9px;padding:12px;font:inherit;color:var(--ink)}.edit-panel textarea{min-height:105px;resize:vertical}.save-bar{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-top:20px;padding:18px 0;background:#f7f9f8;position:sticky;bottom:0}.save-bar button{background:var(--brand);color:white;border:0;border-radius:9px;padding:12px 20px;font:inherit;font-weight:700;cursor:pointer}.editor-actions{display:flex;gap:.6rem;flex-wrap:wrap}.studio-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;align-items:start}.studio-grid .website-grid{grid-template-columns:1fr;gap:1rem}.studio-grid .section-menu{position:static;display:flex;overflow-x:auto;gap:.25rem}.studio-grid .section-link{width:auto;white-space:nowrap}.studio-grid .edit-panel{padding:1.25rem}.studio-grid .save-bar{position:static;flex-wrap:wrap}.studio-preview{position:sticky;top:calc(var(--admin-header-height) + 1rem);min-width:0;overflow:hidden;border:1px solid var(--line);border-radius:14px;background:white}.studio-preview header{padding:.75rem 1rem;border-bottom:1px solid var(--line)}.studio-preview :is(h3,p){margin:0}.studio-preview p{color:var(--muted);font-size:.875rem}.studio-preview iframe{display:block;width:100%;height:max(24rem,calc(100dvh - 10rem));border:0}@media(max-width:900px){.studio-grid{grid-template-columns:1fr}.studio-preview{position:static}}.message{padding:13px;background:#e7f2e9;border-radius:9px;margin-bottom:18px}@media(max-width:750px){.website-grid{grid-template-columns:1fr}.section-menu{position:static;display:flex;overflow-x:auto;gap:5px}.section-link{width:auto;white-space:nowrap}.edit-panel{padding:20px}}</style><div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap"><div><h2 style="margin:0">Website content</h2><p class="muted">Edit one section at a time. Changes are saved together.</p></div><div class="editor-actions"><a class="button" href="'+base+'/website'+(studio?'':'?view=studio')+'">'+(studio?'Website content':'Split editor')+'</a><a class="button" href="'+base+'/preview" target="_blank" rel="noopener noreferrer">Preview website</a><a class="button" href="'+base+'/website?view=studio-v2">Component split editor</a></div></div>'+(msg?'<p class="message" role="status">'+(msg==="saved"?"Website content saved. Review the preview before publishing.":"Unable to save. Please check the required fields.")+'</p>':"")+(studio?'<div class="studio-grid">':'')+'<form method="post" action="'+base+'/config?return='+(componentStudio?'studio-v2':studio?'studio':'website')+'" id="website-form"><div class="website-grid"><nav class="section-menu" aria-label="Website sections">'+menu+'</nav><div>'+panels+'<div class="save-bar"><span class="muted" id="save-note">Changes are not saved until you select Save.</span><button type="submit">Save website content</button></div></div></div></form>'+(studio?preview+'</div>':'')+'<script>(function(){const buttons=[...document.querySelectorAll("[data-section]")],panels=[...document.querySelectorAll("[data-panel]")];buttons.forEach(b=>b.addEventListener("click",()=>{buttons.forEach(x=>x.setAttribute("aria-current",String(x===b)));panels.forEach(p=>p.hidden=p.dataset.panel!==b.dataset.section)}));document.getElementById("website-form").addEventListener("input",()=>document.getElementById("save-note").textContent="Unsaved changes");})();</script>'+studioScript;
 return new NextResponse(customerWorkspaceShell({id,school:String(demo.data.school_name||req.data.request.school||"Customer"),active:"website",status:String(req.data.request.status||"preparing"),body}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Frame-Options":"DENY"}});
}
