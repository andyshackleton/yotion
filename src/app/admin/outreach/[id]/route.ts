import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../../lib/yotion-admin-auth";
import { outreachHtml, outreachWorkspace } from "../../../../lib/yotion-outreach-admin";
import { emptyOutreachBrief, getOutreach, outreachDemoLink, outreachIdPattern } from "../../../../lib/yotion-outreach";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
  const { id } = await context.params;
  if (id === "new") return outreachHtml(outreachWorkspace({ id: randomUUID(), brief: emptyOutreachBrief }));
  if (!outreachIdPattern.test(id)) return new NextResponse("Outreach record not found", { status: 404 });
  const record = await getOutreach(id);
  if (!record) return new NextResponse("Outreach record not found", { status: 404 });
  return outreachHtml(outreachWorkspace({
    id, brief: record.brief, invitationSent: Boolean(record.invitation_sent_at),
    firstVisitedAt: record.first_visited_at, lastVisitedAt: record.last_visited_at,
    ...(request.nextUrl.searchParams.get("edit") === "1" ? { editing: true } : { tokenLink: outreachDemoLink(record.token) }),
  }));
}
