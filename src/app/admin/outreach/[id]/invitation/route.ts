import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../../../lib/yotion-admin-csrf";
import { db } from "../../../../../lib/yotion-db";
import { outreachHtml, outreachWorkspace } from "../../../../../lib/yotion-outreach-admin";
import { getOutreach, outreachDemoLink, outreachIdPattern } from "../../../../../lib/yotion-outreach";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
  const { id } = await context.params;
  const record = outreachIdPattern.test(id) ? await getOutreach(id) : null;
  if (!record) return new NextResponse("Outreach record not found", { status: 404 });
  return outreachHtml(outreachWorkspace({
    id, brief: record.brief, tokenLink: outreachDemoLink(record.token),
    invitation: { email: record.invitation_email ?? "", sent: Boolean(record.invitation_sent_at) },
  }));
}

export async function POST(request: NextRequest, context: Context) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url), 303);
  if (!isSameOriginPost(request)) return new NextResponse("Forbidden", { status: 403 });
  const { id } = await context.params;
  const record = outreachIdPattern.test(id) ? await getOutreach(id) : null;
  if (!record) return new NextResponse("Outreach record not found", { status: 404 });
  const destination = new URL("/admin/outreach/" + id + "/invitation", request.url);
  if (record.invitation_sent_at) return NextResponse.redirect(destination, 303);

  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim();
  const tokenLink = outreachDemoLink(record.token);
  const render = (invitation: NonNullable<Parameters<typeof outreachWorkspace>[0]["invitation"]>, status = 200) =>
    outreachHtml(outreachWorkspace({ id, brief: record.brief, tokenLink, invitation: { email, ...invitation } }), status);
  if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    return render({ error: "Enter a valid recipient email address." }, 422);
  }

  const from = process.env.YOTION_FROM_EMAIL;
  const apiKey = process.env.RESEND_API_KEY;
  const subject = "A demo for " + record.brief.school;
  const greeting = record.brief.instructor ? "Hi " + record.brief.instructor + "," : "Hi,";
  const text = `${greeting}

I put together a private demo for ${record.brief.school} so you can see how your online presence could look.

View your demo: ${tokenLink}

If you have a question, just reply. If you’d prefer no further contact, please let me know.

Andy
Yotion`;
  const payload = { from, to: [email], reply_to: "hello@yotion.co.uk", subject, text };
  const fingerprint = createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  const review = { subject, text, fingerprint };
  if (form.get("action") === "review") return render({ review });
  if (form.get("action") !== "send" || form.get("fingerprint") !== fingerprint) {
    return render({ review, error: "Review the current invitation before sending." }, 409);
  }
  if (!apiKey || !from) return render({ review, error: "Email sending is unavailable." }, 503);

  const { data: claimed, error: claimError } = await db().rpc("yotion_admin_claim_outreach_invitation", {
    p_id: id, p_payload: payload,
  });
  if (claimError) return render({ review, error: "The invitation could not be prepared for sending. Try again." }, 503);
  if (!claimed) return render({ error: "An invitation already exists for this demo. Check the invitation status before trying again." }, 409);

  let messageId: string;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", "Idempotency-Key": "yotion-outreach-invitation-" + id },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Email provider returned " + response.status);
    const result = await response.json();
    if (typeof result.id !== "string" || !result.id) throw new Error("Missing email message ID");
    messageId = result.id;
  } catch {
    return render({ review, error: "Sending could not be confirmed. Retry this invitation with the same recipient." }, 503);
  }

  const { data: recorded, error: recordError } = await db().rpc("yotion_admin_finish_outreach_invitation", {
    p_id: id, p_message_id: messageId,
  });
  if (recordError || !recorded) {
    return render({ review, error: "The email provider accepted the invitation. Retry with the same recipient to record its status." }, 503);
  }
  return NextResponse.redirect(destination, 303);
}
