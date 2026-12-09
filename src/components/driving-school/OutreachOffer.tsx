import { outreachPlans } from "../../lib/yotion-outreach-offer";
import "./outreach-offer.css";

const feedback: Record<string, string> = {
  received: "Your question has been sent to Andy.",
  confirm: "Tick the confirmation box to stop further outreach.",
  invalid: "Check your details and try again.",
  unavailable: "That action could not be completed. Please try again or email hello@yotion.co.uk.",
};

export function OutreachOffer({ action, optedOut, purchased, result }: {
  action: string; optedOut: boolean; purchased: boolean; result?: string;
}) {
  return <aside id="yotion-offer" className="outreach-offer" aria-label="Yotion plans and next steps">
    <details open={Boolean(result)}>
      <summary>See how Yotion works</summary>
      <div className="outreach-offer-content">
        <h2>Choose how Yotion looks after your online presence</h2>
        <p>Both plans include hosting and maintenance, with no setup fee. You own and renew your domain. Cancel before your next renewal and your service continues to the end of the paid period.</p>
        {result && Object.hasOwn(feedback, result) && <p role="status">{feedback[result]}</p>}
        {purchased ? <p role="status">A paid order is linked to this demo. Check your email for the setup link.</p> :
          <div className="outreach-offer-plans">
            {Object.entries(outreachPlans).map(([id, plan]) => <article key={id}>
              <h3>{plan.name}</h3>
              <p><strong>{plan.price}</strong> {plan.period}</p>
              <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
              <form action={action} method="post">
                <input type="hidden" name="plan" value={id} />
                <button name="action" value="checkout">Choose {plan.name}</button>
              </form>
            </article>)}
          </div>}
        <p><a href="https://yotion.co.uk/terms">Service terms</a></p>
        <details open={result === "received" || result === "invalid"}>
          <summary>Ask Andy a question</summary>
          <form action={action} method="post">
            <label>Your email <input name="email" type="email" maxLength={254} required /></label>
            <label>Your question <textarea name="message" maxLength={2000} rows={4} required /></label>
            <button name="action" value="question">Send question</button>
          </form>
        </details>
        {optedOut ? <p role="status">Your preference is saved. Yotion will stop outreach to you about this demo.</p> :
          <details open={result === "confirm" || result === "opt-out"}>
            <summary>No further contact</summary>
            <form action={action} method="post">
              <label className="outreach-offer-confirm"><input name="confirm" type="checkbox" value="yes" required /> Stop further outreach about this demo.</label>
              <button name="action" value="opt-out">Confirm no further contact</button>
            </form>
          </details>}
      </div>
    </details>
  </aside>;
}
