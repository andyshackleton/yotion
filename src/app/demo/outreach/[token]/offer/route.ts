import { NextRequest } from "next/server";
import { db, hashToken } from "../../../../../lib/yotion-db";
import { isSameOriginPost } from "../../../../../lib/yotion-admin-csrf";
import { outreachDemoLink } from "../../../../../lib/yotion-outreach";
import { outreachPlans } from "../../../../../lib/yotion-outreach-offer";
import { stripeOrderConfigurations } from "../../../../../lib/yotion-stripe-order";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" };

export async function POST(request: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!isSameOriginPost(request)) return new Response("Invalid request origin.", { status: 403, headers });
  const { token } = await context.params;
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return new Response("Demo unavailable.", { status: 404, headers });
  const p_hash = hashToken(token);
  const redirect = (url: URL) => new Response(null, { status: 303, headers: { ...headers, Location: url.href } });
  const back = new URL(outreachDemoLink(token));
  const form = await request.formData().catch(() => null);
  const action = form?.get("action");
  const returnToOffer = (result: string) => {
    back.searchParams.set("offer", result);
    back.hash = "yotion-offer";
    return redirect(back);
  };
  if (action === "opt-out") {
    if (form?.get("confirm") !== "yes") return returnToOffer("confirm");
    const { data, error } = await db().rpc("yotion_outreach_opt_out", { p_hash });
    return returnToOffer(!error && data === true ? "stopped" : "unavailable");
  }
  if (action === "question") {
    const email = String(form?.get("email") ?? "").trim();
    const message = String(form?.get("message") ?? "").trim();
    if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || !message || message.length > 2000) {
      return returnToOffer("invalid");
    }
    const { data, error } = await db().rpc("yotion_save_outreach_question", { p_hash, p_email: email, p_message: message });
    return returnToOffer(!error && data === true ? "received" : "unavailable");
  }
  const plan = form?.get("plan");
  if (action !== "checkout" || (plan !== "essential" && plan !== "managed")) return returnToOffer("invalid");
  if (!stripeOrderConfigurations().some(config => config.liveMode)) return returnToOffer("unavailable");
  const { data, error } = await db().rpc("yotion_create_outreach_checkout", { p_hash, p_plan: plan });
  if (error || typeof data !== "string") return returnToOffer("unavailable");
  const checkout = new URL(outreachPlans[plan].checkout);
  checkout.searchParams.set("client_reference_id", "yotion-outreach-" + data);
  return redirect(checkout);
}
