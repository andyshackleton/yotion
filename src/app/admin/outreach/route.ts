import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../lib/yotion-admin-csrf";
import { queueStyles } from "../../../lib/yotion-admin-queue";
import { adminShell } from "../../../lib/yotion-admin-shell";
import { db } from "../../../lib/yotion-db";
import { escapeOrderHtml as esc } from "../../../lib/yotion-order-progress";
import { outreachHtml, outreachWorkspace } from "../../../lib/yotion-outreach-admin";
import { outreachIdPattern, outreachWebsiteConfig, readOutreachBrief } from "../../../lib/yotion-outreach";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
  const { data, error } = await db().rpc("yotion_admin_outreach_queue");
  const body = `<section><div class="queue-header"><div><h1 class="admin-heading">Outreach</h1>
    <p>Prepare and review private demos for driving schools.</p></div>
    <a class="queue-link outreach-primary" href="/admin/outreach/new">New outreach</a></div>
    ${error ? '<p class="queue-notice" role="alert">Outreach could not be loaded. Refresh to try again.</p>' :
      data?.length ? `<div class="table-scroll"><table class="orders-table" aria-label="Outreach">
      <thead><tr><th scope="col">Driving school</th><th scope="col">Status</th><th scope="col">Next action</th></tr></thead>
      <tbody>${(data as { id: string; school_name: string; invitation_sent_at: string | null }[]).map(row => {
        const href = "/admin/outreach/" + encodeURIComponent(row.id);
        return `<tr><td><a class="order-name" href="${href}">${esc(row.school_name)}</a></td>
          <td><span class="badge launched">${row.invitation_sent_at ? "Invitation sent" : "Demo ready"}</span></td><td><a class="queue-link" href="${href}">Review demo</a></td></tr>`;
      }).join("")}</tbody></table></div>` :
      '<div class="queue-empty"><h2>No outreach demos yet</h2><p>Create one from the driving school’s details.</p></div>'}
    </section>`;
  return outreachHtml(adminShell({
    title: "Outreach", section: "outreach", body,
    styles: queueStyles + ".queue-header .queue-link.outreach-primary{background:var(--yotion-green);color:white}",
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
