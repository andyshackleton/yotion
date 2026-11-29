import { after, NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../lib/yotion-admin-csrf";
import { adminShell } from "../../../lib/yotion-admin-shell";
import { db } from "../../../lib/yotion-db";
import { escapeOrderHtml as esc } from "../../../lib/yotion-order-progress";
import { finishOutreachSearch, outreachQueue, startOutreachSearch } from "../../../lib/yotion-outreach";

export const dynamic = "force-dynamic";
export const maxDuration = 240;
const path = "/admin/outreach";
const decisions = { review: "Needs review", email: "Email", post: "Post", skip: "Skip" };

type Evidence = {
  name: string; locality: string; email: string; postal_address: string;
  website_url: string; suggested_company_number: string; evidence: string;
  company: { company_name: string; company_number: string; company_status: string; type: string } | null;
};

type Prospect = {
  id: string; decision: keyof typeof decisions; details: Evidence;
  possible_matches: string[] | null;
  sources: { url: string; observation: Evidence }[];
};

function reviewCard(row: Prospect) {
  const detail = row.details;
  const evidence = row.sources ?? [];
  return `<details class="panel"><summary><strong>${esc(detail.name)}</strong>
    <span>${esc(detail.locality)} · ${decisions[row.decision]}</span></summary>
    <dl><dt>Website</dt><dd>${esc(detail.website_url || "No independent website found")}</dd>
    <dt>Email</dt><dd>${esc(detail.email || "Unverified")}</dd>
    <dt>Postal address</dt><dd>${esc(detail.postal_address || "Unverified")}</dd>
    <dt>Companies House candidate</dt><dd>${esc(detail.company ? [detail.company.company_name, detail.company.company_number, detail.company.company_status, detail.company.type].join(" · ") :
      detail.suggested_company_number || "No reliable match")}</dd></dl>
    ${row.possible_matches?.length ? `<p>Possible related records with a shared mailbox or company: ${esc(row.possible_matches.join(", "))}</p>` : ""}
    <p>${esc(detail.evidence)}</p>
    <ul>${evidence.map(({ url, observation }) => `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>
      <br>${esc([observation.email, observation.postal_address, observation.evidence].filter(Boolean).join(" · "))}</li>`).join("")}</ul>
    <form method="post" action="${path}"><input type="hidden" name="id" value="${esc(row.id)}">
    <label>Contact method <select name="decision">${Object.entries(decisions).map(([value, label]) =>
      `<option value="${value}"${row.decision === value ? " selected" : ""}>${label}</option>`).join("")}</select></label>
    <button class="primary">Save decision</button></form></details>`;
}

export async function GET(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
  const rawPage = Number(request.nextUrl.searchParams.get("page") ?? 0);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 && rawPage < 10000 ? rawPage : 0;
  try {
    const { runs, prospects } = await outreachQueue(null, page);
    const keyMissing = !(process.env.YOTION_OPENAI_API_KEY || process.env.OPENAI_API_KEY);
    const body = `<h1 class="admin-heading">Outreach prospects</h1>
      ${keyMissing ? '<p>Configure the OpenAI API key to start searching.</p>' : ""}
      <form class="panel" method="post" action="${path}">
        <label>Search area <input name="area" required maxlength="100" placeholder="Liverpool"></label>
        <label>Maximum new prospects <input name="limit" type="number" min="1" max="50" value="25" required></label>
        <button class="primary"${keyMissing ? " disabled" : ""}>${runs.length ? "Find more prospects" : "Find prospects"}</button>
      </form>
      <h2>Recent searches</h2>
      <ul>${runs.map((run: { area: string; status: string; added: number; duplicates: number; created_at: string }) =>
        `<li>${esc(run.area)} · ${esc(new Date(run.created_at).toLocaleString("en-GB", { timeZone: "Europe/London" }))} · ${esc(run.status)}
          ${run.status === "complete" ? `· ${run.added} new · ${run.duplicates} already known` : ""}</li>`).join("") || "<li>No searches yet</li>"}</ul>
      <h2>Review queue</h2>
      <p>Check the source evidence and mailbox ownership before approving a contact method.</p>
      ${prospects.slice(0, 50).map(reviewCard).join("") || "<p>No prospects on this page.</p>"}
      <nav aria-label="Prospect pages">${page > 0 ? `<a href="${path}?page=${page - 1}">Previous page</a> ` : ""}
      ${prospects.length > 50 ? `<a href="${path}?page=${page + 1}">Next page</a>` : ""}</nav>`;
    return new NextResponse(adminShell({ title: "Yotion Outreach", section: "outreach", body, styles: `
      .panel{padding:1rem;margin:.8rem 0;overflow-wrap:anywhere}
      summary{cursor:pointer} summary span{margin-left:.7rem;color:var(--yotion-muted)}
      form.panel,details form{display:flex;align-items:end;flex-wrap:wrap;gap:.75rem}
      label{display:grid;gap:.25rem} input,select{padding:.45rem}
      button.primary{padding:.5rem .9rem;border:0;background:var(--yotion-green);color:white;cursor:pointer}
      button:disabled{opacity:.5;cursor:default} dt{font-weight:700} dd{margin:0 0 .5rem}
    ` }), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Yotion outreach queue unavailable", error);
    return new NextResponse("The outreach queue is unavailable. Check the database migration and try again.", { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url), 303);
  if (!isSameOriginPost(request)) return new NextResponse("Invalid origin", { status: 403 });
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  if (id) {
    const decision = String(form.get("decision") ?? "");
    if (!/^[a-f0-9-]{36}$/i.test(id) || !Object.hasOwn(decisions, decision)) {
      return new NextResponse("Invalid prospect decision", { status: 400 });
    }
    const { error } = await db().rpc("yotion_outreach_decide", { p_id: id, p_decision: decision });
    if (error) return new NextResponse("Could not save the decision", { status: 500 });
  } else {
    const area = String(form.get("area") ?? "").trim().replace(/\s+/g, " ");
    const limit = Number(form.get("limit"));
    if (!area || area.length > 100 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
      return new NextResponse("Enter an area and a limit between 1 and 50", { status: 400 });
    }
    if (!(process.env.YOTION_OPENAI_API_KEY || process.env.OPENAI_API_KEY)) {
      return new NextResponse("Configure the OpenAI API key first", { status: 503 });
    }
    const run = await startOutreachSearch(area, limit);
    after(() => finishOutreachSearch(run.id, area, limit, run.query));
  }
  return NextResponse.redirect(new URL(path, request.url), 303);
}
