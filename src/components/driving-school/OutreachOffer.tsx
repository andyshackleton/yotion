"use client";

import { useEffect, useRef } from "react";
import { outreachPlans } from "../../lib/yotion-outreach-offer";
import "./outreach-offer.css";

const feedback: Record<string, string> = {
  received: "Your question has been sent to Yotion.",
  confirm: "Tick the confirmation box to stop further outreach.",
  invalid: "Check your details and try again.",
  unavailable: "That action could not be completed. Please try again or email hello@yotion.co.uk.",
};

export function OutreachOffer({ action, optedOut, purchased, result }: {
  action: string; optedOut: boolean; purchased: boolean; result?: string;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = panel.current;
    if (result && dialog && !dialog.open) dialog.showModal();
  }, [result]);

  return <>
    <button ref={launcher} type="button" className="outreach-offer-launch"
      aria-haspopup="dialog" aria-controls="yotion-offer" onClick={() => panel.current?.showModal()}>
      <img src="https://yotion.co.uk/yotion-icon.svg" alt="" width={28} height={28} />
      See how Yotion works
    </button>
    <dialog ref={panel} id="yotion-offer" className="outreach-offer" aria-labelledby="outreach-offer-title"
      onClose={() => launcher.current?.focus()} onClick={event => {
        if (event.target === event.currentTarget) panel.current?.close();
      }}>
      <div className="outreach-offer-sheet">
        <header className="outreach-offer-header">
          <div className="outreach-offer-brand"><img src="https://yotion.co.uk/yotion-icon.svg" alt="" width={34} height={34} />Yotion</div>
          <button type="button" className="outreach-offer-close" aria-label="Close Yotion panel"
            onClick={() => panel.current?.close()}>×</button>
        </header>
        <div className="outreach-offer-content">
          <h2 id="outreach-offer-title">Your online presence, looked after by Yotion</h2>
          <p>Both plans include hosting and maintenance, with no setup fee. You own and renew your domain. Cancel before your next renewal and your service continues to the end of the paid period.</p>
          {result && Object.hasOwn(feedback, result) && <p role="status">{feedback[result]}</p>}
          {purchased ? <p role="status">A paid order is linked to this demo. Check your email for the setup link.</p> :
            <div className="outreach-offer-plans">
              {Object.entries(outreachPlans).map(([id, plan]) => <article key={id} className={plan.recommended ? "outreach-plan-recommended" : undefined}>
                {plan.recommended && <span className="outreach-plan-badge">Recommended</span>}
                <span className="outreach-plan-cadence">{plan.cadence}</span>
                <h3>{plan.name}</h3>
                <p className="outreach-plan-price">{plan.price} <small>{plan.period}</small></p>
                <p><strong>{plan.renewal}</strong></p>
                <p>{plan.description}</p>
                {plan.supportingText && <p>{plan.supportingText}</p>}
                <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
                <form action={action} method="post">
                  <input type="hidden" name="plan" value={id} />
                  <button name="action" value="checkout">{plan.cta}</button>
                </form>
              </article>)}
            </div>}
          <p><a href="https://yotion.co.uk/terms">Service terms</a></p>
          <details open={result === "received" || result === "invalid"}>
            <summary>Ask Yotion a question</summary>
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
      </div>
    </dialog>
  </>;
}
