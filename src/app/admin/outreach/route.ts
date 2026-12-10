import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../lib/yotion-admin-csrf";
import { queueSearch, queueStyles } from "../../../lib/yotion-admin-queue";
import { queueOverviewStyles } from "../../../lib/yotion-admin-queue-overview";
import { adminIcon } from "../../../lib/yotion-admin-icons";
import { adminShell } from "../../../lib/yotion-admin-shell";
import { db } from "../../../lib/yotion-db";
import { escapeOrderHtml as esc } from "../../../lib/yotion-order-progress";
import { outreachHtml, outreachWorkspace } from "../../../lib/yotion-outreach-admin";
import { outreachIdPattern, outreachWebsiteConfig, readOutreachBrief } from "../../../lib/yotion-outreach";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
  const { data, error } = await db().rpc("yotion_admin_outreach_offer_queue");
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  const rows: { id: string; school_name: string; status: string }[] = data ?? [];
  const visible = rows.filter(row => row.school_name.toLowerCase().includes(query.toLowerCase()));
  const statusTone: Record<string, string> = {
    "Demo ready": "launched",
    "Invitation sent": "sent",
    "Question received": "blocked",
    "Purchased": "launched",
    "Do not contact": "wait",
  };
  const tableRows = visible.map(row => {
    const href = "/admin/outreach/" + encodeURIComponent(row.id);
    return `<tr>
      <td><a class="order-name" href="${href}">${esc(row.school_name)}</a></td>
      <td><span class="badge ${statusTone[row.status] ?? ""}">${esc(row.status)}</span></td>
      <td class="outreach-action"><a class="queue-link" href="${href}" aria-label="Open workspace for ${esc(row.school_name)}">
        <span>Open workspace</span>${adminIcon("chevron")}</a></td>
    </tr>`;
  }).join("");
  const body = `<section class="outreach-queue" aria-labelledby="outreach-title">
    <header class="queue-header">
      <div><h1 class="admin-heading" id="outreach-title">Outreach</h1>
      <p>Prepare private demos and track invitations and replies.</p></div>
      <div class="outreach-header-actions"><a class="queue-link" href="/admin/outreach/prospects">Prospect Finder</a>
      <a class="queue-link outreach-primary" href="/admin/outreach/new">${adminIcon("send")} New outreach</a></div>
    </header>
    ${error ? '<p class="queue-notice" role="alert">Outreach could not be loaded. Refresh to try again.</p>' : `
      <div class="queue-panel">
        ${rows.length ? `<div class="queue-tools">
          <form method="get" action="/admin/outreach">
            ${queueSearch("Search outreach by driving school",query,"Search driving schools")}
            <button class="queue-link" type="submit">Search</button>
            ${query ? '<a class="queue-link" href="/admin/outreach">Clear</a>' : ""}
          </form>
          <p class="queue-count">${query ? visible.length + " of " : ""}${rows.length} ${rows.length === 1 ? "demo" : "demos"}</p>
        </div>` : ""}
        ${tableRows ? `<div class="table-scroll"><table class="orders-table" aria-label="Outreach demos">
          <thead><tr><th scope="col">Driving school</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
          <tbody>${tableRows}</tbody></table></div>`
          : query ? '<div class="queue-empty"><h2>No matching driving schools</h2><p><a href="/admin/outreach">View all outreach demos</a></p></div>'
          : '<div class="queue-empty"><h2>No outreach demos yet</h2><p>Create one from the driving school’s details.</p></div>'}
      </div>`}
  </section>`;
  return outreachHtml(adminShell({
    title: "Outreach", section: "outreach", body,
    styles: `${queueStyles}${queueOverviewStyles}
      .outreach-queue .queue-header{align-items:center}
      .outreach-header-actions{display:flex;flex-wrap:wrap;gap:.5rem}
      .outreach-queue .admin-heading{font-size:clamp(1.75rem,3vw,2.25rem);font-weight:700}
      .outreach-queue .outreach-primary{gap:.45rem;background:var(--yotion-green);color:white;font-weight:600}
      .outreach-queue .outreach-primary:hover{background:var(--yotion-ink)}
      .outreach-queue .queue-tools form{flex:0 1 26rem}
      .outreach-queue .table-scroll{border:0;border-radius:0;box-shadow:none}
      .outreach-queue .orders-table{min-width:0}
      .outreach-queue .orders-table :is(th,td){padding:.8rem clamp(.6rem,1.5vw,1.15rem)}
      .outreach-queue .orders-table th:first-child{width:56%}
      .outreach-queue .orders-table th:nth-child(2){width:25%}
      .outreach-queue .orders-table th:last-child{width:19%;text-align:right}
      .outreach-queue .order-name{font-weight:600}
      .outreach-queue .outreach-action{text-align:right}
      .outreach-action .queue-link{white-space:nowrap;gap:.35rem}
      .outreach-queue .orders-table .badge.sent{background:#e9eff8;color:#314d71}
      @media(max-width:600px){
        .outreach-action .queue-link{width:36px;min-height:36px;padding:0}
        .outreach-action .queue-link span{display:none}
      }
    `,
  }), error ? 503 : 200);
}

export async function POST(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url), 303);
  if (!isSameOriginPost(request)) return new NextResponse("Forbidden", { status: 403 });
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  if (!outreachIdPattern.test(id)) return new NextResponse("Invalid outreach reference", { status: 400 });
  const editing = form.get("edit") === "1";
  const { brief, errors } = readOutreachBrief(form);
  if (Object.keys(errors).length) return outreachHtml(outreachWorkspace({ id, brief, editing, errors }), 422);
  const { data, error } = await db().rpc("yotion_admin_save_outreach", {
    p_id: id, p_brief: brief, p_config: outreachWebsiteConfig(brief),
    p_token: randomBytes(24).toString("base64url"), p_edit: editing,
  });
  if (error || !data) return outreachHtml(outreachWorkspace({ id, brief, editing, failed: true }), 503);
  return NextResponse.redirect(new URL("/admin/outreach/" + id, request.url), 303);
}
