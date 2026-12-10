import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../../lib/yotion-admin-csrf";
import { adminShell } from "../../../../lib/yotion-admin-shell";
import { queueStyles } from "../../../../lib/yotion-admin-queue";
import { escapeOrderHtml as esc } from "../../../../lib/yotion-order-progress";
import { emptyOutreachBrief, outreachIdPattern } from "../../../../lib/yotion-outreach";
import { outreachHtml, outreachWorkspace } from "../../../../lib/yotion-outreach-admin";
import { companyRegisterUrl, isOutreachSuppressed, readEmailEvidence } from "../../../../lib/yotion-outreach-email";
import {
  loadProspects, prospectEmailEvidence, prospectUrl, saveProspects, verifyProspectCompany, type SavedProspect,
} from "../../../../lib/yotion-prospect-directory";
import { findProspects } from "../../../../lib/yotion-prospect-finder";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

const path = "/admin/outreach/prospects";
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
    <div class="prospect-card-heading"><div><h3>${esc(row.school)}</h3><p>${esc(row.locality)} · ${esc(websiteStatus[details.websiteStatus] ?? websiteStatus.unknown)}</p></div>
      <form method="post"><input type="hidden" name="id" value="${esc(row.id)}">
        <button class="queue-link" name="action" value="prepare">Prepare demo</button>
      </form></div>
    ${details.summary ? `<p>${esc(details.summary)}</p>` : ""}
    ${contacts ? `<dl class="prospect-facts">${contacts}</dl>` : ""}
    ${sources.length ? `<div class="prospect-sources">${sources.join("")}</div>` : ""}
    <small>Last found ${esc(dateFormat.format(new Date(row.last_found_at)))}</small>
  </li>`;
}

function render({ area = "Liverpool", limit = 10, query = "", page = 1, rows = [], notice = "", error = "", status = 200 }: {
  area?: string; limit?: number; query?: string; page?: number; rows?: SavedProspect[];
  notice?: string; error?: string; status?: number;
}) {
  const pageLink = (target: number) => `${path}?${new URLSearchParams({ q: query, page: String(target) })}`;
  return outreachHtml(adminShell({
    title: "Prospect Finder",
    section: "outreach",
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
    `,
    body: `<section class="prospect-search">
      <a href="/admin/outreach">Back to Outreach</a>
      <header><h1 class="admin-heading">Prospect Finder</h1>
        <p>Find local driving schools and instructors, including those with their own website or a social profile.</p></header>
      <form method="post" class="queue-panel prospect-form">
        <label>Town, city or postcode area<input name="area" value="${esc(area)}" required maxlength="80"></label>
        <label>School or instructor seen on the road (optional)<input name="sighting" maxlength="120" placeholder="e.g. Bleu"></label>
        <label>Maximum results<input name="limit" type="number" min="1" max="15" value="${limit}" required></label>
        <button class="queue-link" type="submit">Find and save prospects</button>
      </form>
      ${notice ? `<p role="status">${esc(notice)}</p>` : ""}
      ${error ? `<p class="queue-notice" role="alert">${esc(error)}</p>` : ""}
      <div class="prospect-list-heading">
        <h2>Saved prospects</h2>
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
      </nav>
    </section>
    <script>
      const form = document.querySelector(".prospect-form");
      const button = form.querySelector("button");
      form.addEventListener("submit", () => {
        button.disabled = true;
        button.textContent = "Finding prospects…";
      });
      window.addEventListener("pageshow", () => {
        button.disabled = false;
        button.textContent = "Find and save prospects";
      });
    </script>`,
  }), status);
}

export async function GET(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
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
  if (form.get("action") === "prepare") {
    const id = form.get("id") ?? "";
    if (!outreachIdPattern.test(id)) return new NextResponse("Prospect not found", { status: 404 });
    try {
      const [row] = await loadProspects("", 1, id);
      if (!row) return new NextResponse("Prospect not found", { status: 404 });
      const evidence = readEmailEvidence(key => key === "companyNumber" ? row.company_number ?? row.details.companyNumber : row.details[key]);
      if (await isOutreachSuppressed(row.school, evidence)) {
        return render({ rows: [row], error: "This business is on the do-not-contact list.", status: 409 });
      }
      return outreachHtml(outreachWorkspace({ id: randomUUID(), brief: {
        ...emptyOutreachBrief, school: row.school, transmission: row.details.transmission ?? emptyOutreachBrief.transmission,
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
    return render({ area: area.slice(0, 80), error: "Enter a UK area and a result limit from 1 to 15.", status: 422 });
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
    return render({ area, limit, rows, error: "The search could not be completed. Try again.", status: 503 });
  }
}
