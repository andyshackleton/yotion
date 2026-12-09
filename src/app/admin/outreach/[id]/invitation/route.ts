import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../../../lib/yotion-admin-csrf";
import { escapeOrderHtml as esc } from "../../../../../lib/yotion-order-progress";
import { db } from "../../../../../lib/yotion-db";
import { outreachHtml, outreachWorkspace } from "../../../../../lib/yotion-outreach-admin";
import { getOutreach, getOutreachActivity, outreachDemoLink, outreachIdPattern } from "../../../../../lib/yotion-outreach";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
  const { id } = await context.params;
  const record = outreachIdPattern.test(id) ? await getOutreach(id) : null;
  if (!record) return new NextResponse("Outreach record not found", { status: 404 });
  return outreachHtml(outreachWorkspace({
    id, brief: record.brief, tokenLink: outreachDemoLink(record.token), activity: await getOutreachActivity(id),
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
  const optOutLink = tokenLink + "?offer=opt-out#yotion-offer";
  const text = `${greeting}

I put together a private demo for ${record.brief.school} so you can see how your online presence could look.

View your demo: ${tokenLink}

If you have a question, just reply. If you’d prefer no further contact, please let me know.

Andy
Yotion

No further contact: ${optOutLink}`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f0f2f4;color:#172e2b;font-family:Arial,sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;border:1px solid #dce6dd;border-radius:12px;background:#fff">
    <tr><td style="padding:20px 24px;background:#203a34;color:#fff;font-size:20px;font-weight:bold">Yotion</td></tr>
    <tr><td style="padding:24px;font-size:16px;line-height:1.55">
      <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25">${esc(subject)}</h1>
      <p>${esc(greeting)}</p>
      <p>I put together a private demo for ${esc(record.brief.school)} so you can see how your online presence could look.</p>
      <p><a href="${esc(tokenLink)}" style="display:inline-block;padding:12px 20px;background:#175e4c;color:#fff;text-decoration:none;border-radius:7px;font-weight:bold">View your demo</a></p>
      <p>If you have a question, just reply. If you’d prefer no further contact, please let me know.</p>
      <p style="margin-bottom:0">Andy</p><p><a href="${esc(optOutLink)}">No further contact</a></p>
    </td></tr></table></td></tr></table></body></html>`;
  const payload = record.invitation_payload ?? { from, to: [email], reply_to: "hello@yotion.co.uk", subject, text, html };
  const fingerprint = createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  const review = { subject: payload.subject, text: payload.text, fingerprint };
  if (record.invitation_payload && record.invitation_email?.toLowerCase() !== email.toLowerCase()) {
    return render({ error: "Retry with the original recipient address." }, 409);
  }
  if (form.get("action") === "review") return render({ review });
  if (form.get("action") !== "send" || form.get("fingerprint") !== fingerprint) {
    return render({ review, error: "Review the current invitation before sending." }, 409);
  }
  if (!apiKey || !from) return render({ review, error: "Email sending is unavailable." }, 503);

  const { data: claimed, error: claimError } = await db().rpc("yotion_admin_claim_outreach_invitation", {
    p_id: id, p_payload: payload,
  });
  if (claimError) return render({ review, error: "The invitation could not be prepared for sending. Try again." }, 503);
  if (!claimed) return render({ error: "This invitation cannot be sent. Check whether the recipient has opted out or the demo already has an invitation." }, 409);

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
