import { db } from "../../../lib/yotion-db";
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../lib/yotion-admin-csrf";
import { adminShell } from "../../../lib/yotion-admin-shell";
import { queueStyles } from "../../../lib/yotion-admin-queue";
import { escapeOrderHtml as esc } from "../../../lib/yotion-order-progress";
import { emptyOutreachBrief, outreachIdPattern } from "../../../lib/yotion-outreach";
import { outreachHtml, outreachWorkspace } from "../../../lib/yotion-outreach-admin";
import { companyRegisterUrl, isOutreachSuppressed, readEmailEvidence } from "../../../lib/yotion-outreach-email";
import {
  loadProspects, prospectEmailEvidence, prospectUrl, saveProspects, verifyProspectCompany, type SavedProspect,
} from "../../../lib/yotion-prospect-directory";
import { findProspects } from "../../../lib/yotion-prospect-finder";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

const path = "/admin/prospects";
const websiteStatus = {
  "no-site-found": "No standalone website found",
  unknown: "Website status unknown",
  "has-website": "Website found",
};
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Europe/London" });

function externalLink(url: string | undefined, label: string) {
  const safe = prospectUrl(url);
  return safe ? `<a href="${esc(safe)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : "";
}

function prospectCard(row: SavedProspect) {
  const details = row.details;
  const company = row.company_number ?? details.companyNumber;
  const fields = [
    ["Business email", details.email],
    ["Business phone", details.phone],
    ["Published business address", details.businessAddress],
    ["Teaching areas", details.teachingAreas],
    ["Published lesson prices", details.lessonPricing],
    ["Transmission", details.transmission ? { both: "Manual and automatic", manual: "Manual", automatic: "Automatic" }[details.transmission] : ""],
    ["Registered company", details.companyName],
  ] as const;
  const contacts = fields.filter(([, value]) => value).map(([label, value]) =>
    `<div><dt>${label}</dt><dd>${esc(value ?? "")}</dd></div>`).join("");
  const sources = [externalLink(details.profile, "Business profile"), externalLink(details.website, "Website"),
    company && externalLink(companyRegisterUrl(company), `Companies House · ${company}`),
    ...(details.sources ?? []).filter(source => source !== details.profile && source !== details.website &&
      (!company || source !== companyRegisterUrl(company)))
      .map((source, index) => externalLink(source, `Source ${index + 1}`))].filter(Boolean);
  return `<li class="queue-panel prospect-card">
    <div class="prospect-row"><span><a href="${path}?business=${esc(row.id)}"><strong>${esc(row.school)}</strong></a><small>${esc(row.locality)}</small></span><span class="presence">${esc(websiteStatus[details.websiteStatus] ?? websiteStatus.unknown)}</span><a class="queue-link" href="${path}?business=${esc(row.id)}">Open workspace</a></div><details><summary>Quick details</summary><div class="evidence">
    ${details.summary ? `<p>${esc(details.summary)}</p>` : ""}
    ${contacts ? `<dl class="prospect-facts">${contacts}</dl>` : ""}
    ${sources.length ? `<div class="prospect-sources">${sources.join("")}</div>` : ""}
    <small>Last found ${esc(dateFormat.format(new Date(row.last_found_at)))}</small>
    <p><a class="queue-link" href="${path}?business=${esc(row.id)}">Open business workspace</a></p>
    <form method="post"><input type="hidden" name="id" value="${esc(row.id)}"><button class="queue-link" name="action" value="prepare">Prepare demo</button></form></div></details>
  </li>`;
}

function render({ discover = false, area = "Liverpool", limit = 10, query = "", page = 1, rows = [], notice = "", error = "", status = 200 }: {
  discover?: boolean; area?: string; limit?: number; query?: string; page?: number; rows?: SavedProspect[];
  notice?: string; error?: string; status?: number;
}) {
  const pageLink = (target: number) => `${path}?${new URLSearchParams({ q: query, page: String(target) })}`;
  return outreachHtml(adminShell({
    title: "Prospect Finder",
    section: "prospects",
    styles: `${queueStyles}
      .prospect-search{max-width:66rem}.prospect-search header{margin:1rem 0}
      .prospect-form{display:flex;flex-wrap:wrap;align-items:end;gap:1rem;padding:1rem}
      .prospect-form label{display:grid;gap:.35rem;font-weight:600}
      .prospect-form input{min-height:44px;border:1px solid var(--yotion-line);border-radius:8px;padding:.55rem .7rem;font:inherit}
      .prospect-form label:first-child{flex:1 1 16rem}
      .prospect-form input[type=number]{width:8ch}
      .prospect-search button{min-height:44px;cursor:pointer}
      .prospect-results{display:grid;gap:.75rem;padding:0;list-style:none}
      .prospect-card{padding:1rem}
      .prospect-card-heading,.prospect-list-heading,.prospect-sources,.prospect-pages{display:flex;flex-wrap:wrap;align-items:center;gap:.65rem 1rem}
      .prospect-card-heading,.prospect-list-heading{justify-content:space-between}
      .prospect-card h3,.prospect-card p{margin:0 0 .4rem}
      .prospect-card>small{display:block;margin-top:.65rem;color:var(--yotion-muted)}
      .prospect-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:.65rem 1rem}
      .prospect-facts dt{font-weight:600}.prospect-facts dd{margin:0;overflow-wrap:anywhere}
      .prospect-search{margin:auto}.workflow{display:flex;gap:1.5rem;border-bottom:1px solid var(--yotion-line);margin:1.5rem 0}
      .workflow a{padding:.7rem 0;text-decoration:none;color:inherit}.workflow [aria-current=page]{font-weight:700;border-bottom:3px solid #216852}
      .prospect-search h2{margin:1rem 0 .25rem}.prospect-list-heading .prospect-form{padding:.5rem 0}
      .prospect-results{gap:0;border:1px solid var(--yotion-line);border-radius:12px;overflow:hidden}
      .prospect-results .prospect-card{border:0;border-radius:0;padding:0;box-shadow:none}.prospect-card+.prospect-card{border-top:1px solid var(--yotion-line)}
      .prospect-row{display:grid;grid-template-columns:minmax(10rem,1fr) minmax(10rem,.65fr) auto;align-items:center;gap:1rem;padding:1rem;cursor:pointer}
      .prospect-row small{display:block;color:var(--yotion-muted)}.review-label,.prospect-sources a{color:#195c49;font-weight:600}
      .prospect-card summary{padding:.3rem 1rem .7rem;cursor:pointer;color:var(--yotion-muted)}
      .evidence{border-top:1px solid var(--yotion-line);padding:1rem;background:#fafcfb}.evidence form{margin-top:1rem}
      @media(max-width:650px){.prospect-row{grid-template-columns:1fr auto}.presence{grid-row:2}.review-label{grid-column:2;grid-row:1/3}.prospect-form label,.prospect-form input{min-width:0;max-width:100%}}
    `,
    body: `<section class="prospect-search">

      <header><h1 class="admin-heading">Prospects</h1><a class="queue-link" href="/admin/prospects/capture">Add business</a>
      </header><nav class="workflow" aria-label="Prospect workflows"><a href="${path}" ${discover ? "" : 'aria-current="page"'}>Review directory</a><a href="${path}?view=discover" ${discover ? 'aria-current="page"' : ""}>Find schools</a></nav>
      ${notice ? `<p role="status">${esc(notice)}</p>` : ""}
      ${error ? `<p role="alert">${esc(error)}</p>` : ""}
      ${discover ? `<h2>Add schools to the directory</h2><p>Search an area or enter a name you saw on a learner car. Matches are saved for review.</p>
      <form method="post" class="queue-panel prospect-form">
        <label>Town, city or postcode area<input name="area" value="${esc(area)}" required maxlength="80"></label>
        <label>School or instructor seen on the road (optional)<input name="sighting" maxlength="120" placeholder="e.g. Bleu"></label>
        <label>Maximum results<input name="limit" type="number" min="1" max="15" value="${limit}" required></label>
        <button class="queue-link" type="submit">Find and save prospects</button>
      </form>
      ` : `
      <div class="prospect-list-heading">
        <div><h2>Review prospects</h2><p>Open a school to check its website, business details and sources.</p></div>
        <form method="get" action="${path}" class="prospect-form">
          <label>Search saved prospects<input name="q" value="${esc(query)}" maxlength="80" placeholder="School or area"></label>
          <button class="queue-link" type="submit">Search directory</button>
          ${query ? `<a href="${path}">Clear</a>` : ""}
        </form>
      </div>
      ${rows.length ? `<ul class="prospect-results">${rows.slice(0, 50).map(prospectCard).join("")}</ul>`
        : `<p>${query ? "No saved prospects match this search." : "No prospects to display."}</p>`}
      <nav class="prospect-pages" aria-label="Directory pages">
        ${page > 1 ? `<a href="${esc(pageLink(page - 1))}">Previous page</a>` : ""}
        ${rows.length > 50 ? `<a href="${esc(pageLink(page + 1))}">Next page</a>` : ""}
      </nav>`}
    </section>
    <script>
      const form = document.querySelector(".prospect-form[method=post]");
      if (form) {
      const button = form.querySelector("button");
      form.addEventListener("submit", () => {
        button.disabled = true;
        button.textContent = "Finding prospects…";
      });
      window.addEventListener("pageshow", () => {
        button.disabled = false;
        button.textContent = "Find and save prospects";
      });
      }
    </script>`,
  }), status);
}

type BusinessDetails = {
 profiles: {kind:string;url:string}[];
 contacts: {kind:string;destination:string;source_url?:string}[];
 addresses: {raw_address:string;suitability:string;delivery_status:string;source_url?:string}[];
 sources: string[];
 history: {outreach_id:string;created_at:string;invitation_sent_at?:string;first_visited_at?:string;opted_out_at?:string}[];
 duplicates: {business_id:string;possible_duplicate_id:string;matching_signals:string[]}[];
};
async function businessWorkspace(id:string, notice = "") {
 const [row] = await loadProspects("",1,id);
 if (!row) return new NextResponse("Business not found",{status:404});
 const result=await db().rpc("yotion_admin_business_details",{p_id:id});
 if(result.error || !result.data) throw new Error("Business details unavailable");
 const d=result.data as BusinessDetails;
 const section=(heading:string,items:string[],empty:string)=>`<section class="queue-panel business-section"><h2>${esc(heading)}</h2>${items.length?`<ul>${items.map(item=>`<li>${item}</li>`).join("")}</ul>`:`<p>${esc(empty)}</p>`}</section>`;
 return outreachHtml(adminShell({title:row.school,section:"prospects",styles:queueStyles+`
 .business-workspace{max-width:66rem;margin:auto}.business-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr));gap:1rem}.business-section{padding:1.25rem;overflow-wrap:anywhere}.business-section h2{font-size:1.1rem;margin:0 0 .75rem}.business-section li{margin:.6rem 0}.business-section ul{padding-left:1.2rem}.business-section p{color:var(--yotion-muted)}`,
 body:`<section class="business-workspace"><a href="${path}">Back to business directory</a><h1 class="admin-heading">${esc(row.school)}</h1><p>${esc(row.locality)} · ${esc(websiteStatus[row.details.websiteStatus]??websiteStatus.unknown)}</p><p>Discovered information is not confirmation of marketing eligibility.</p>${notice ? `<p role="status">${esc(notice)}</p>` : ""}<form method="post" onsubmit="this.querySelector(\'button\').disabled=true;this.querySelector(\'button\').textContent=\'Researching business…\'"><input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="action" value="research"><button class="queue-link" type="submit">Research business</button></form><form method="post"><input type="hidden" name="id" value="${esc(id)}"><button class="queue-link" name="action" value="prepare">Prepare demo</button></form><div class="business-grid">
 ${section("Digital presence",d.profiles.map(p=>externalLink(p.url,p.kind+" · "+p.url)),"No profiles recorded.")}
 ${section("Contact channels",d.contacts.map(p=>esc(p.kind+": "+p.destination)+" "+externalLink(p.source_url,"Source")),"No contact channels recorded.")}
 ${section("Correspondence addresses",d.addresses.map(a=>esc(a.raw_address)+" · "+esc(a.suitability)+" · "+esc(a.delivery_status)+" "+externalLink(a.source_url,"Source")),"No correspondence address recorded.")}
 ${section("Research evidence",d.sources.map(s=>externalLink(s,s)),"No sources recorded.")}
 ${section("Outreach history",d.history.map(h=>esc(h.opted_out_at?"Opted out":h.invitation_sent_at?"Invitation sent": "Demo prepared")+" · "+esc(dateFormat.format(new Date(h.invitation_sent_at??h.created_at)))),"No linked outreach records. Historical matching is incomplete; this does not establish that the business has never been contacted.")}
 ${section("Possible duplicates",d.duplicates.map(p=>`<a href="${path}?business=${esc(p.business_id===id?p.possible_duplicate_id:p.business_id)}">Review matching business</a> · ${esc(p.matching_signals.join(", "))}`),"No matching candidates detected.")}
 </div></section>`}));
}
export async function GET(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
  const business=request.nextUrl.searchParams.get("business");
  if(business!==null){
    if(!outreachIdPattern.test(business)) return new NextResponse("Business not found",{status:404});
    try{return await businessWorkspace(business,request.nextUrl.searchParams.get("researched")==="1"?"Research saved.":request.nextUrl.searchParams.get("researched")==="0"?"No sufficiently corroborated match found. Existing information retained.":"");}catch(error){console.error("Business workspace load failed",error instanceof Error?error.message:"Unknown error");return render({error:"The business workspace could not be loaded. Try again.",status:503});}
  }
  if (request.nextUrl.searchParams.get("view") === "discover") return render({ discover: true });
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  const requestedPage = Number(request.nextUrl.searchParams.get("page"));
  const page = Number.isInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10_000 ? requestedPage : 1;
  const count = request.nextUrl.searchParams.get("saved");
  const notice = query && count && /^\d{1,2}$/.test(count)
    ? Number(count) > 0 ? `Saved or refreshed ${count} ${count === "1" ? "prospect" : "prospects"} for ${query}.`
      : `No prospects with a suitable public source were found for ${query}.`
    : "";
  try {
    return render({ query, page, rows: await loadProspects(query, page), notice });
  } catch {
    return render({ query, page, error: "The saved directory could not be loaded. Try again.", status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url), 303);
  if (!isSameOriginPost(request)) return new NextResponse("Forbidden", { status: 403 });

  const form = new URLSearchParams(await request.text());
  if (form.get("action") === "research") {
    const id=form.get("id")??"";
    if(!outreachIdPattern.test(id)) return new NextResponse("Business not found",{status:404});
    try {
      const [row]=await loadProspects("",1,id);
      if(!row) return new NextResponse("Business not found",{status:404});
      const matches=await findProspects(row.locality,[],3,row.school);
      const key=(v:string)=>v.toLocaleLowerCase("en-GB").replace(/[^\p{L}\p{N}]+/gu,"");
      const match=matches.find(m=>key(m.school)===key(row.school)&&key(m.locality)===key(row.locality)&&(
        Boolean(m.website&&m.website===row.details.website) ||
        Boolean(m.profile&&m.profile===row.details.profile) ||
        Boolean(m.sources.some(s=>row.details.sources.includes(s)))
      ));
      let saved=false;
      if(match){
        const result=await db().rpc("yotion_admin_enrich_business",{p_id:id,p_details:await verifyProspectCompany(match)});
        if(result.error) throw new Error("Enrichment write failed");
        saved=result.data===true;
      }
      const url=new URL(path,request.url);url.searchParams.set("business",id);url.searchParams.set("researched",saved?"1":"0");
      return NextResponse.redirect(url,303);
    }catch(error){console.error("Business research failed",error instanceof Error?error.message:"Unknown error");return businessWorkspace(id,"Research could not be completed. Existing information retained.");}
  }
  if (form.get("action") === "prepare") {
    const id = form.get("id") ?? "";
    if (!outreachIdPattern.test(id)) return new NextResponse("Prospect not found", { status: 404 });
    try {
      const [row] = await loadProspects("", 1, id);
      if (!row) return new NextResponse("Prospect not found", { status: 404 });
      const history = await db().rpc("yotion_admin_business_details",{p_id:id});
      if(history.error || !history.data) throw new Error("Business history unavailable");
      const existing = (history.data as BusinessDetails).history[0];
      if(existing) return NextResponse.redirect(new URL("/admin/outreach/"+existing.outreach_id,request.url),303);
      const evidence = readEmailEvidence(key => key === "companyNumber" ? row.company_number ?? row.details.companyNumber : row.details[key]);
      if (await isOutreachSuppressed(row.school, evidence)) {
        return render({ rows: [row], error: "This business is on the do-not-contact list.", status: 409 });
      }
      return outreachHtml(outreachWorkspace({ id: randomUUID(), brief: {
        ...emptyOutreachBrief, businessId: row.id, school: row.school, transmission: row.details.transmission ?? emptyOutreachBrief.transmission,
        emailEvidence: prospectEmailEvidence(row),
      } }));
    } catch {
      return render({ error: "Could not prepare this prospect. Try again.", status: 503 });
    }
  }

  const area = (form.get("area") ?? "").trim();
  const limit = Number(form.get("limit"));
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .,'’()\-]{0,79}$/u.test(area) ||
      !Number.isInteger(limit) || limit < 1 || limit > 15) {
    return render({ discover: true, area: area.slice(0, 80), error: "Enter a UK area and a result limit from 1 to 15.", status: 422 });
  }
  try {
    const existing = await loadProspects(area, 1);
    const sighting = (form.get("sighting") ?? "").trim().slice(0, 120);
    const found = await findProspects(area, sighting ? [] : existing.map(row => row.school), limit, sighting);
    const saved = found.length ? await saveProspects(await Promise.all(found.map(verifyProspectCompany))) : 0;
    const url = new URL(path, request.url);
    url.searchParams.set("q", area);
    url.searchParams.set("saved", String(saved));
    return NextResponse.redirect(url, 303);
  } catch (error) {
    console.error("Yotion Prospect Finder failed", error);
    const rows = await loadProspects("", 1).catch(() => []);
    return render({ discover: true, area, limit, rows, error: "The search could not be completed. Try again.", status: 503 });
  }
}
