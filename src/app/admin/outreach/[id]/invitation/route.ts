import sharp from "sharp";
import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../../../lib/yotion-admin-csrf";
import { escapeOrderHtml as esc } from "../../../../../lib/yotion-order-progress";
import { db } from "../../../../../lib/yotion-db";
import { outreachHtml, outreachWorkspace } from "../../../../../lib/yotion-outreach-admin";
import { getOutreach, getOutreachActivity, outreachDemoLink, outreachIdPattern } from "../../../../../lib/yotion-outreach";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const thumbnailId = "yotion-demo-preview";
const maxThumbnailBytes = 240_000;
const inputOptions = { limitInputPixels: 20_000_000 };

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

  let thumbnail: string | undefined;
  let thumbnailNotice: string | undefined;
  try {
    if (!record.invitation_payload) {
      const file = form.get("thumbnail");
      const reviewed = form.get("reviewed_thumbnail");
      if (form.get("action") === "review" && file instanceof File && file.size) {
        if (file.size > 3_000_000) return render({ error: "Choose a cropped screenshot under 3 MB." }, 422);
        const input = sharp(Buffer.from(await file.arrayBuffer()), inputOptions);
        const { format } = await input.metadata();
        if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("Unsupported screenshot");
        thumbnail = (await input.rotate().resize({ width: 720, height: 600, fit: "inside", withoutEnlargement: true })
          .flatten({ background: "#ffffff" }).jpeg({ quality: 80 }).toBuffer()).toString("base64");
      } else if (form.get("action") === "review") {
        try {
          const session = request.cookies.get("yotion_admin")?.value;
          if (!session) throw new Error("Admin session unavailable");
          const { captureOutreachThumbnail } = await import("../../../../../lib/yotion-outreach-thumbnail");
          thumbnail = await captureOutreachThumbnail(id, session);
        } catch {
          console.warn("Could not capture the outreach demo thumbnail");
          thumbnailNotice = "The demo thumbnail couldn’t be generated. Go back to retry or upload a screenshot, or send this invitation without an image.";
        }
      } else if (form.get("action") === "send" && typeof reviewed === "string" && reviewed) {
        if (reviewed.length > maxThumbnailBytes * 4 / 3 || !/^[A-Za-z0-9+/]+={0,2}$/.test(reviewed)) throw new Error("Invalid thumbnail");
        const bytes = Buffer.from(reviewed, "base64");
        const { format, width, height } = await sharp(bytes, inputOptions).metadata();
        if (format !== "jpeg" || !width || !height || width > 720 || height > 600 || bytes.toString("base64") !== reviewed) {
          throw new Error("Invalid thumbnail");
        }
        thumbnail = reviewed;
      }
      if (thumbnail && thumbnail.length > maxThumbnailBytes * 4 / 3) throw new Error("Thumbnail too large");
    }
  } catch {
    return render({ error: "Choose a cropped JPG, PNG or WebP screenshot, then review the invitation again." }, 422);
  }

  const from = process.env.YOTION_FROM_EMAIL;
  const apiKey = process.env.RESEND_API_KEY;
  const subject = "A private preview for " + record.brief.school;
  const greeting = record.brief.instructor ? "Hi " + record.brief.instructor + "," : "Hi,";
  const introduction = "I’m Andy from Yotion. I help driving instructors build a professional online presence and look after it for them.";
  const preview = `I put together a private preview for ${record.brief.school}. The idea is to help more local learners discover your school, get a feel for how you teach and feel confident getting in touch. If you like what you see, I can get it set up and keep it up to date for you.`;
  const reassurance = "It’s only visible to people with the link, and there’s no sign-up to view it.";
  const reply = "If you have a question or would prefer me not to follow up, just reply.";
  const action = "View your private preview";
  const optOutLink = tokenLink + "?offer=opt-out#yotion-offer";
  const text = `${greeting}

${introduction}

${preview}

${action}: ${tokenLink}

${reassurance}

${reply}

Andy

No further contact: ${optOutLink}`;
  const html = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#f0f2f4;color:#172e2b;font-family:Arial,sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:16px 12px">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;border:1px solid #dce6dd;border-radius:12px;background:#fff">
    <tr><td style="padding:12px 20px;background:#203a34;color:#fff;font-size:17px;font-weight:bold">Yotion</td></tr>
    <tr><td style="padding:20px;font-size:16px;line-height:1.55">
      <p style="margin-top:0">${esc(greeting)}</p>
      <p>${introduction}</p>
      <p>${esc(preview)}</p>
      <p><a href="${esc(tokenLink)}" style="display:inline-block;padding:12px 20px;background:#175e4c;color:#fff;text-decoration:none;border-radius:7px;font-weight:bold">${action}</a></p>
      ${thumbnail ? `<p><img src="cid:${thumbnailId}" alt="Preview of ${esc(record.brief.school)}" width="480" style="display:block;width:100%;max-width:480px;height:auto;border-radius:8px"></p>` : ""}
      <p>${reassurance}</p>
      <p>${reply}</p>
      <p style="margin-bottom:0">Andy</p>
      <p style="margin:16px 0 0;font-size:13px"><a href="${esc(optOutLink)}" style="color:#365d55">No further contact</a></p>
    </td></tr></table></td></tr></table></body></html>`;
  const payload = record.invitation_payload ?? {
    from, to: [email], reply_to: "hello@yotion.co.uk", subject, text, html,
    ...(thumbnail ? { attachments: [{ filename: "demo-preview.jpg", content_type: "image/jpeg", content_id: thumbnailId, content: thumbnail }] } : {}),
  };
  const fingerprint = createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  const review = {
    subject: payload.subject, text: payload.text, fingerprint, thumbnailNotice,
    thumbnail: payload.attachments?.find(attachment => attachment.content_id === thumbnailId)?.content,
  };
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
