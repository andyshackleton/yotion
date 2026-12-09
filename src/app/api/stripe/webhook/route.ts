import { sendAdminOrderEmail } from "../../../../lib/yotion-admin-order-email";
import type Stripe from "stripe";
import { sendOrderEmail } from "../../../../lib/yotion-order-email";
import { db } from "../../../../lib/yotion-db";
import { stripeOrderConfigurations, verifyOrderEvent } from "../../../../lib/yotion-stripe-order";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const configurations = stripeOrderConfigurations();
  if (!configurations.length) return new Response("Ordering is not configured", { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing Stripe signature", { status: 400 });

  const verified = verifyOrderEvent(await request.text(), signature, configurations);
  if (!verified) return new Response("Invalid Stripe event", { status: 400 });
  const { event, config } = verified;
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return new Response(null, { status: 204 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const plan = typeof session.payment_link === "string" ? config.plans.get(session.payment_link) : undefined;
  if (!plan || session.payment_status !== "paid") return new Response(null, { status: 204 });

  const email = session.customer_details?.email;
  if (session.mode !== "subscription" || session.currency !== "gbp" ||
      session.amount_total !== plan.total || typeof session.subscription !== "string" || !email) {
    console.error("Yotion Stripe checkout data did not match its configured plan", event.id);
    return new Response("Unexpected checkout details", { status: 422 });
  }

  try {
    const payment = {
      p_session_id: session.id,
      p_subscription_id: session.subscription,
      p_email: email,
      p_plan: plan.name,
      p_amount: plan.total,
    };
    const reference = session.client_reference_id;
    const outreach = reference?.startsWith("yotion-outreach-");
    if (reference && (outreach || reference.startsWith("yotion-demo-"))) {
      const intent = reference.slice(outreach ? "yotion-outreach-".length : "yotion-demo-".length);
      const recordFailure = async (reason:string) => {
        const result = await db().rpc("yotion_record_conversion_failure",{
          p_session:session.id,p_event:event.id,p_reference:reference,p_subscription:payment.p_subscription_id,
          p_plan:plan.name,p_amount:plan.total,p_live:event.livemode,p_reason:reason
        });
        if(result.error)throw result.error;
      };
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(intent)) {
        console.error("Yotion invalid demo conversion reference", event.id);
        await recordFailure("Invalid conversion reference");
        return new Response("Invalid conversion reference", { status: 503 });
      }
      if (outreach && !event.livemode) {
        await recordFailure("Outreach checkout requires a live payment");
        return new Response("Invalid outreach checkout mode", { status: 503 });
      }
      const conversion = { ...payment, p_intent_id: intent, p_paid_at: new Date(event.created * 1000).toISOString() };
      const { data, error } = outreach
        ? await db().rpc("yotion_record_outreach_checkout", conversion)
        : await db().rpc("yotion_record_demo_conversion", { ...conversion, p_live_mode: event.livemode });
      if (error || typeof data !== "string") {
        console.error("Yotion demo conversion requires reconciliation", event.id, error?.code);
        await recordFailure(error?.message || "Conversion returned no order reference");
        return new Response("Conversion processing could not be completed", { status: 503 });
      }
      const resolved=await db().rpc("yotion_resolve_conversion_failure",{p_session:session.id});
      if(resolved.error)throw resolved.error;
    } else {
      const { error } = await db().rpc("yotion_record_paid_order", payment);
      if (error) throw error;
    }
    const deliveries = await Promise.allSettled([
      sendOrderEmail("welcome", { session: session.id }),
      sendAdminOrderEmail("order", { session: session.id }),
    ]);
    if (deliveries.some(result => result.status === "rejected")) {
      console.error("Yotion paid order notification failed", event.id, deliveries.map(result => result.status));
      return new Response("Order notification could not be completed", { status: 503 });
    }
    return new Response(null, { status: 204 });
  } catch {
    console.error("Yotion could not process a Stripe order", event.id);
    return new Response("Order processing could not be completed", { status: 503 });
  }
}
