import "server-only";
import { db } from "./yotion-db";
import { money, orderPlan } from "./yotion-order-progress";

export type AdminOrderEmailKind = "order" | "submission";

export async function sendAdminOrderEmail(kind: AdminOrderEmailKind, identifier: { session: string } | { token: string }) {
  const client = db();
  if ("session" in identifier) {
    const { error } = await client.rpc("yotion_start_order_setup", { p_session: identifier.session });
    if (error) throw error;
  }
  const { data, error } = await client.rpc("yotion_admin_order_email", {
    p_session: "session" in identifier ? identifier.session : null,
    p_token: "token" in identifier ? identifier.token : null,
  });
  if (error) throw error;
  const order = data?.[0];
  if (!order) throw new Error("Administrator order email details unavailable");
  if (kind === "order" ? order.admin_order_sent_at : order.admin_submission_sent_at || !order.submitted_at) return;

  const test = String(order.stripe_session_id).startsWith("cs_test_");
  if (test && String(order.customer_email).toLowerCase() !== process.env.YOTION_ORDER_TEST_EMAIL?.trim().toLowerCase()) return;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.YOTION_FROM_EMAIL;
  const to = process.env.YOTION_ENQUIRY_TO?.trim();
  if (!key || !from || !to) throw new Error("Administrator order email is not configured");

  const params = new URLSearchParams();
  if (test) params.set("view", "test");
  params.set("order", String(order.order_reference));
  const link = "https://yotion.co.uk/admin/orders?" + params.toString();
  const subject = (test ? "[TEST] " : "") + (kind === "order" ? "Yotion — New paid order" : "Yotion — Website ready for preparation");
  const details = order.details || {};
  const lines = [
    test ? "Sandbox test order — no live payment." : "",
    kind === "order" ? "A new paid order has been received." : "The customer has submitted their website details.",
    "Order reference: " + order.order_reference,
    "Plan: " + orderPlan(String(order.plan)),
    "Paid today: " + money(Number(order.amount_paid)),
    "Customer email: " + order.customer_email,
    ...(kind === "submission" ? ["Driving school: " + String(details.school || "Not supplied"), "Teaching area: " + String(details.areas || "Not supplied")] : []),
    "",
    "Open order workspace:",
    link,
  ];
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
      "Idempotency-Key": "yotion-admin-order/" + kind + "/" + order.order_reference,
    },
    body: JSON.stringify({ from, to: [to], reply_to: "hello@yotion.co.uk", subject, text: lines.join("\n") }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Administrator order email provider returned " + response.status);
  const marked = await client.rpc("yotion_mark_admin_order_email_sent", { p_session: order.stripe_session_id, p_kind: kind });
  if (marked.error) throw marked.error;
}
