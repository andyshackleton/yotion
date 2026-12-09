import { db } from "./yotion-db";
import { escapeOrderHtml as esc, money, orderPlan, orderRenewal, orderToken } from "./yotion-order-progress";

type EmailKind = "welcome" | "progress";

export async function sendOrderEmail(kind: EmailKind, identifier: { session: string } | { token: string }) {
  const client = db();
  if ("session" in identifier) {
    const { error } = await client.rpc("yotion_start_order_setup", { p_session: identifier.session });
    if (error) throw error;
  }
  const { data, error } = await client.rpc("yotion_order_email", {
    p_session: "session" in identifier ? identifier.session : null,
    p_token: "token" in identifier ? identifier.token : null,
  });
  if (error) throw error;
  const order = data?.[0];
  if (!order || !orderToken.test(order.access_token)) throw new Error("Order email details unavailable");

  const sentAt = kind === "welcome" ? order.welcome_sent_at : order.progress_sent_at;
  if (sentAt || (kind === "progress" && !order.submitted_at)) return;

  // Keep sandbox emails within an explicitly chosen test inbox.
  if (order.stripe_session_id.startsWith("cs_test_") &&
      order.customer_email.toLowerCase() !== process.env.YOTION_ORDER_TEST_EMAIL?.trim().toLowerCase()) return;

  const key = process.env.RESEND_API_KEY;
  const from = process.env.YOTION_FROM_EMAIL;
  if (!key || !from) throw new Error("Order email is not configured");
  const page = kind === "welcome" ? "setup" : "progress";
  const link = `https://yotion.co.uk/order/${page}?key=${encodeURIComponent(order.access_token)}`;
  const subject = kind === "welcome" ? "Welcome to Yotion — your order is confirmed" : "We’ve received your Yotion website details";
  const summary = `Order reference: ${order.order_reference}\nPlan: ${orderPlan(order.plan)}\nPaid today: ${money(order.amount_paid)}`;
  const renewal = `Renews automatically at ${orderRenewal(order.plan, order.amount_paid)}.`;
  const text = kind === "welcome"
    ? `Thank you for choosing Yotion. Your order is confirmed.\n\n${summary}\n${renewal}\n\nStart or resume your website setup:\n${link}\n\nKeep this link private. Your progress is saved when you continue to the next step, so you can return when you’re ready.`
    : `Thank you for sending your school details. We’ll review them and prepare your website. You’ll be able to review it before it goes live.\n\nOrder reference: ${order.order_reference}\n\nView your website progress:\n${link}\n\nKeep this link private.`;
  const html = kind === "welcome" ? `<!doctype html><html lang="en-GB"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body style="margin:0;background:#f1f5f0;color:#172e2b;font:16px/1.55 Arial,sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 12px">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:white;border:1px solid #dce6dd;border-radius:14px">
      <tr><td style="padding:14px 22px;background:#203a34;color:white;font-size:19px;font-weight:700">Yotion</td></tr>
      <tr><td style="padding:22px">
        <p style="margin:0 0 6px;color:#175e4c;font-size:13px;font-weight:700">PAYMENT CONFIRMED</p>
        <h1 style="margin:0 0 10px;font:700 26px/1.2 Arial,sans-serif">Your order is confirmed</h1>
        <p style="margin:0 0 18px">Thank you for choosing Yotion. Tell us about your driving school and we’ll start preparing your online presence.</p>
        <p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;padding:13px 20px;background:#175e4c;color:white;text-decoration:none;border-radius:8px;font-weight:700">Start my website setup</a></p>
        <p style="margin:0 0 20px;color:#465d51;font-size:14px">Keep this link private. Your progress is saved when you continue to the next step, so you can return when you’re ready.</p>
        <h2 style="margin:0 0 8px;font:700 18px/1.3 Arial,sans-serif">Order summary</h2>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f8f2;border-radius:8px;font-size:14px">
          <tr><td style="padding:14px">
            <strong>${esc(orderPlan(order.plan))}</strong><br>
            Paid today: ${esc(money(order.amount_paid))}<br>
            ${esc(renewal)}<br>
            <span style="font-size:12px;overflow-wrap:anywhere">Order reference: ${esc(order.order_reference)}</span>
          </td></tr>
        </table>
        <p style="margin:20px 0 0;color:#465d51;font-size:14px">Need a hand? Just reply to this email.</p>
      </td></tr>
    </table></td></tr></table></body></html>` : undefined;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `yotion-order/${kind}/${order.order_reference}`,
    },
    body: JSON.stringify({ from, to: [order.customer_email], reply_to: "hello@yotion.co.uk", subject, text, html }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Order email provider returned ${response.status}`);
  const marked = await client.rpc("yotion_mark_order_email_sent", { p_token: order.access_token, p_kind: kind });
  if (marked.error) throw marked.error;
}
