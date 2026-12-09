import { db } from "./yotion-db";
import { escapeOrderHtml } from "./yotion-order-progress";

export async function getWebsiteLaunchEmail(websiteId: string) {
  const { data, error } = await db().rpc("yotion_website_launch_email", { p_website_id: websiteId });
  if (error) throw error;
  return data?.[0] as { customer_email: string; hostname: string; sent_at: string | null } | undefined;
}

export async function deliverWebsiteLaunchEmail(websiteId: string) {
  try {
    const email = await getWebsiteLaunchEmail(websiteId);
    if (!email || email.sent_at) return "saved";

    const key = process.env.RESEND_API_KEY;
    const from = process.env.YOTION_FROM_EMAIL;
    if (!key || !from) throw new Error("Launch email is not configured");

    const url = `https://${email.hostname}/`;
    const link = escapeOrderHtml(url);
    const usesYotionAddress = email.hostname.toLowerCase().endsWith(".yotion.co.uk");
    const subject = usesYotionAddress
      ? "Your website is ready to review"
      : "Your Yotion website is live";
    const heading = usesYotionAddress ? "Your website is ready to review" : "Your website is live";
    const introduction = usesYotionAddress
      ? "Your driving school website is published to its Yotion address for you to review. We’ll connect your own domain for launch."
      : "You can open your driving school website and share the link with learners.";
    const domainHeading = "Next step: connect your own domain";
    const domainInstructions = "Open the private progress link from your Yotion order email and enter the domain you’ve purchased and your DNS provider. From your provider’s account, invite hello@yotion.co.uk to manage DNS and mark the invitation as sent on your progress page. We’ll connect and verify the domain for you.";
    const closing = usesYotionAddress
      ? `${domainHeading}\n\n${domainInstructions}`
      : "Need a hand? Just reply to this email.";
    const text = `${introduction}\n\n${url}\n\n${closing}\n\nYotion`;
    const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1"></head>
      <body style="margin:0;background:#f1f5f0;color:#172e2b;font:16px/1.55 Arial,sans-serif">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 12px">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:white;border:1px solid #dce6dd">
          <tr><td style="padding:14px 22px;background:#203a34;color:white;font-size:19px;font-weight:700">Yotion</td></tr>
          <tr><td style="padding:22px">
            <h1 style="margin:0 0 10px;font:700 26px/1.2 Arial,sans-serif">${heading}</h1>
            <p>${introduction}</p>
            <p><a href="${link}" style="display:inline-block;padding:13px 20px;background:#175e4c;color:white;text-decoration:none;border-radius:8px;font-weight:700">${usesYotionAddress ? "Review your website" : "View your live website"}</a></p>
            <p style="overflow-wrap:anywhere">${link}</p>
            ${usesYotionAddress
              ? `<h2 style="margin:24px 0 8px;font:700 19px/1.3 Arial,sans-serif">${domainHeading}</h2><p style="margin:0">${domainInstructions}</p>`
              : "<p>Need a hand? Just reply to this email.</p>"}
          </td></tr>
        </table></td></tr></table>
      </body></html>`;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `yotion-website-launch/${websiteId}`,
      },
      body: JSON.stringify({ from, to: [email.customer_email], reply_to: "hello@yotion.co.uk", subject, text, html }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Launch email provider returned ${response.status}`);

    const { error } = await db().rpc("yotion_mark_website_launch_email_sent", { p_website_id: websiteId });
    if (error) throw error;
    return "launch-email-sent";
  } catch (error) {
    console.error("Website launch email failed", websiteId, error instanceof Error ? error.message : "Database error");
    return "launch-email-pending";
  }
}
