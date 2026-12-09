import { validCustomHostname } from "../../../lib/yotion-custom-domain";
import { readDomainHandoffs, type DomainHandoff } from "../../../lib/yotion-domain-handoff";
import { customerIcon, type CustomerIcon } from "../../../lib/yotion-customer-icons";
import { itinerarySteps, itineraryTasks, orderDateTime, plannedDateTime, readItinerary, taskStatus } from "../../../lib/yotion-order-itinerary";
import { customerTypography } from "../../../lib/yotion-customer-typography";
import { NextRequest } from "next/server";
import { db } from "../../../lib/yotion-db";
import { isSameOriginPost } from "../../../lib/yotion-admin-csrf";
import { escapeOrderHtml as esc, orderPlan, orderToken } from "../../../lib/yotion-order-progress";
import { orderMessages, renderOrderMessages } from "../../../lib/yotion-order-messages";

export const dynamic = "force-dynamic";

function render(body: string, status = 200) {
  return new Response(`<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Your website progress | Yotion</title><link rel="icon" href="/yotion-icon.svg"><style>
  *{box-sizing:border-box}body{margin:0;background:#f6f8f2;color:#172e2b;font:400 16px/1.65 Arial,sans-serif}
  header{background:white;border-bottom:1px solid #dfe7da}header div,main{max-width:68rem;margin:auto;padding-inline:clamp(1rem,4vw,2rem)}header div{display:flex;min-height:4.5rem;align-items:center;justify-content:space-between;gap:1rem}
  a{color:#175e4c;text-underline-offset:3px}.brand{display:inline-flex;align-items:center;gap:.55rem;text-decoration:none;font-size:1.35rem;font-weight:700;color:#172e2b}
  main{padding-block:clamp(2rem,6vw,4rem)}h1{font-size:clamp(2.1rem,6vw,3.45rem);line-height:1.05;letter-spacing:-.045em;margin:0}h2{font-size:1.35rem;margin:0 0 .5rem}
  .reference{color:#465d51;overflow-wrap:anywhere}.overview{background:#203a34;color:white;border-radius:18px;padding:clamp(1.15rem,4vw,1.8rem);margin:1.6rem 0 1rem;display:flex;align-items:center;justify-content:space-between;gap:1rem 2rem;flex-wrap:wrap}
  .overview h2{margin:0}.overview p{margin:.4rem 0 0;color:#e6eee7;white-space:pre-wrap}
  .identity{display:flex;gap:1rem;align-items:center;margin-bottom:1.4rem}.overview-icon,.task-icon{display:grid;place-items:center;border-radius:12px;flex:none}
  .identity h1{font-size:clamp(1.95rem,5vw,3rem)}
  .identity p{margin:.2rem 0 0}.identity .eyebrow,.overview .eyebrow{font-size:.85rem;font-weight:700;letter-spacing:.015em}
  .overview{display:grid;grid-template-columns:minmax(0,1fr) minmax(10rem,15rem);align-items:center;padding:clamp(1rem,4vw,1.9rem)}
  .overview-content{display:flex;align-items:flex-start;gap:.85rem}.overview-icon{width:2.65rem;height:2.65rem;background:#cfe77a;color:#203a34}.overview .eyebrow{color:#d9ef9b;margin:0 0 .3rem}
  .overview h2{font-size:clamp(1.35rem,3vw,1.85rem)}.overview p{overflow-wrap:anywhere}
  .meter{display:grid;gap:.45rem}.meter progress{width:100%;height:.85rem;accent-color:#cfe77a}.meter strong{font-size:.95rem;color:#e6eee7}
  .task .task-heading{display:flex;align-items:flex-start;gap:.65rem}.task-icon{width:2.35rem;height:2.35rem;background:#edf3e7;color:#175e4c}
  .task-icon svg,.date-chip svg{width:19px;height:19px}.task.is-next{background:#f2f6eb;border-radius:9px;padding-inline:.55rem}
  .task .date-chip{display:flex;align-items:center;gap:.35rem;color:#21483b;font-weight:700}.task .date-chip.subtle{font-weight:400}
  .task .state-note{color:#203a34}
  @media(max-width:690px){.overview{grid-template-columns:1fr}.identity{align-items:flex-start}}
  .card{background:white;border:1px solid #dfe7da;border-radius:16px;margin:1rem 0;padding:clamp(1rem,4vw,1.6rem)}
  .tasks,.activity,.order-messages{list-style:none;margin:0;padding:0}.task,.activity li,.order-messages li{border-top:1px solid #dfe7da;padding:.8rem 0}
  .task{display:grid;grid-template-columns:minmax(0,1fr) minmax(12rem,.65fr);gap:.4rem 1rem}
  .task h3{font-size:1.1rem;margin:0}.task p,.activity p,.order-messages p{margin:.3rem 0 0;color:#465d51;white-space:pre-wrap;overflow-wrap:anywhere}
  .task .meta,time,.subtle{font-size:.9rem;color:#465d51}.task .meta{display:grid;gap:.2rem}
  .badge{display:inline-block;width:fit-content;background:#eef3e6;color:#203a34;border-radius:999px;padding:.12rem .55rem;font-size:.85rem;font-weight:700}
  .badge.blocked{background:#fae4df;color:#7f291f}.badge.complete{background:#d9eddf}.badge.active{background:#dcea9c}
  details>summary{cursor:pointer;font-weight:700}summary svg{vertical-align:middle;width:19px;height:19px;margin-inline:.18rem .35rem;color:#175e4c}.activity,.order-messages{margin-top:.75rem}
  .updates{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.updates .card{margin:0;min-width:0}.order-ref{margin-top:1.2rem;color:#465d51}
  @media(max-width:690px){.updates,.task{grid-template-columns:1fr}}
  form{margin-top:1rem}label{font-weight:700}textarea{display:block;width:100%;margin:.3rem 0 .75rem;resize:vertical;min-height:6rem;border:1px solid #697a70;border-radius:8px;padding:.65rem;font:inherit}
  button,.button{display:inline-block;border:1px solid #172e2b;border-radius:8px;background:#cfe77a;color:#172e2b;padding:.65rem 1rem;font:inherit;cursor:pointer;text-decoration:none}button:hover,.button:hover{background:#e2f39f}:focus-visible{outline:3px solid #175e4c;outline-offset:4px}

  main{padding-block:clamp(1.5rem,5vw,3.25rem) 3rem}
  .identity .eyebrow{color:#175e4c;font-size:.875rem;margin:0 0 .25rem}
  .identity h1{font-size:clamp(2rem,5vw,3.25rem);overflow-wrap:anywhere}
  .overview{border-radius:12px;margin:1.15rem 0}.overview h2{font-size:clamp(1.35rem,3vw,1.8rem)}
  .overview .eyebrow{font-size:.875rem}.overview p:not(.eyebrow){max-width:42rem}
  .meter{padding:.65rem 0}.meter strong{font-size:.9rem;font-weight:400}
  .card{border-radius:12px}.card>h2{margin-bottom:.85rem}
  .task{align-items:center;grid-template-columns:minmax(0,1.45fr) minmax(12rem,.65fr);padding:.9rem .45rem}
  .task.is-next{background:#edf3e9;border-radius:0;border-left:3px solid #175e4c;padding-left:.65rem}
  .task-icon{width:1.85rem;height:1.85rem;background:transparent;border:1px solid #bed0c1;border-radius:50%}
  .task-icon svg,.date-chip svg{width:16px;height:16px}.task .meta{gap:.25rem}.task .date-chip{font-weight:500}
  .updates .card{border-radius:10px}.subtle{font-weight:400}
  @media(max-width:690px){.task{grid-template-columns:1fr}.task .meta{margin-left:2.5rem}}
  .domain-card{scroll-margin-top:1rem;padding:clamp(1rem,4vw,2rem)}
  .domain-card h2{font-size:clamp(1.5rem,4vw,2rem);line-height:1.2;margin:0 0 .55rem}
  .domain-card p{margin:.35rem 0;color:#385449}
  .domain-intro{max-width:43rem}
  .domain-review{display:flex;align-items:center;justify-content:space-between;gap:.6rem 1rem;flex-wrap:wrap;padding:.8rem 1rem;margin:1rem 0;border:1px solid #cdded2;background:#edf4eb;border-radius:8px}
  .domain-review p{margin:0}.domain-review a{font-weight:700}
  .domain-steps{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
  .domain-step{border:1px solid #dfe7da;border-radius:10px;padding:1rem;min-width:0}
  .domain-step h3{display:flex;align-items:center;gap:.55rem;font-size:1.1rem;line-height:1.35;margin:0 0 .55rem}
  .domain-step-number{display:grid;place-items:center;flex:none;width:1.65rem;height:1.65rem;border-radius:50%;background:#203a34;color:white;font-size:.875rem}
  .domain-field{display:grid;gap:.2rem;margin-top:.8rem}
  .domain-field input{width:100%;min-height:44px;padding:.55rem .7rem;border:1px solid #697a70;border-radius:7px;background:white;color:#172e2b;font:inherit}
  .domain-field small{color:#385449;font-size:.875rem}
  .domain-invite{background:#f3f6ed;padding:.55rem .7rem;border-radius:6px;overflow-wrap:anywhere}
  .domain-check{display:flex;align-items:flex-start;gap:.55rem;margin-top:1rem}
  .domain-check input{width:1.1rem;height:1.1rem;margin:.26rem 0 0;flex:none;accent-color:#175e4c}
  .domain-actions{display:flex;align-items:center;gap:.6rem 1rem;flex-wrap:wrap;margin-top:1rem}
  .domain-card .domain-feedback{background:#edf4eb;padding:.65rem .8rem;border-radius:6px}
  .domain-card .domain-feedback[role=alert]{background:#fae4df;color:#7f291f}
  .domain-help{margin-top:1rem;border-top:1px solid #dfe7da;padding-top:.8rem}
  @media(max-width:690px){.domain-steps{grid-template-columns:1fr}}
  ${customerTypography}
  </style></head><body><header><div><a class="brand" href="/"><img src="/yotion-icon.svg" width="30" height="30" alt="">Yotion</a><a href="mailto:hello@yotion.co.uk">Need help?</a></div></header><main>${body}</main></body></html>`, {
    status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" },
  });
}

const unavailable = () => render("<h1>This progress link is unavailable</h1><p>Use the private link in your Yotion email.</p>", 404);
const failed = () => render("<h1>We couldn’t load your website progress</h1><p>Please try again in a moment.</p>", 503);

async function readOrder(token: string) {
  const { data, error } = await db().rpc("yotion_read_order_progress", { p_token: token });
  if (error) throw error;
  return data?.[0];
}

function domainPanel(handoff: DomainHandoff, token: string, result: string | null) {
  const review = handoff.review_hostname;
  const live = handoff.live_hostname;

  if (live) return `<section class="card domain-card" id="domain" aria-labelledby="domain-title">
    <h2 id="domain-title">Your website is live</h2>
    <p>Share this address with learners when you tell them about your driving school.</p>
    <p><a href="https://${esc(live)}/">${esc(live)}</a></p>
  </section>`;

  return `<section class="card domain-card" id="domain" aria-labelledby="domain-title">
    <h2 id="domain-title">Connect your own website address</h2>
    <p class="domain-intro">Your website is ready for you to look through. To launch it at the address you’ll share with learners, tell us the address you’ve bought and invite us to connect it for you. You keep ownership of the address.</p>
    ${review ? `<div class="domain-review"><p><strong>Ready to review on Yotion</strong></p><a href="https://${esc(review)}/">Review your website</a></div>` : ""}
    ${result === "invalid" ? '<p class="domain-feedback" role="alert">Enter an address like example.co.uk and the name of the company that manages it.</p>' : ""}
    ${handoff.invited_at
      ? '<p class="domain-feedback" role="status">You’ve marked the invitation as sent. We’ll check that we can access your settings and connect the address for you.</p>'
      : result === "saved" ? '<p class="domain-feedback" role="status">Address saved. You can come back to this page after you’ve sent the invitation.</p>' : ""}
    <form method="post" action="/order/progress?key=${token}">
      <ol class="domain-steps">
        <li class="domain-step">
          <h3><span class="domain-step-number" aria-hidden="true">1</span> Tell us your website address</h3>
          <div class="domain-field"><label for="hostname">Website address you bought</label>
            <input id="hostname" name="hostname" placeholder="example.co.uk" maxlength="253" required autocapitalize="none" spellcheck="false" aria-describedby="domain-example" value="${esc(handoff.hostname)}">
            <small id="domain-example">Enter just the address, for example <strong>example.co.uk</strong>.</small>
          </div>
          <div class="domain-field"><label for="dns-provider">Company that manages your address</label>
            <input id="dns-provider" name="dns-provider" placeholder="e.g. GoDaddy" maxlength="120" required aria-describedby="provider-example" value="${esc(handoff.dns_provider)}">
            <small id="provider-example">This is usually the company you bought it from. Your purchase email should show the name.</small>
          </div>
        </li>
        <li class="domain-step">
          <h3><span class="domain-step-number" aria-hidden="true">2</span> Invite Yotion to connect it</h3>
          <p>Sign in to that company’s website and look for an option such as <strong>Invite a user</strong> or <strong>Delegate access</strong>.</p>
          <p>Send the invitation to:</p>
          <p class="domain-invite"><strong>hello@yotion.co.uk</strong></p>
          <p>Choose permission to manage the address settings. Your provider may call these <strong>DNS settings</strong>. We’ll make and check the changes for you. Keep your password private.</p>
          <label class="domain-check"><input type="checkbox" name="invited"> I’ve sent Yotion the invitation</label>
        </li>
      </ol>
      <div class="domain-actions">
        <button class="customer-button" name="action" value="domain">Save website address details</button>
        <p>You can save your details before sending the invitation.</p>
      </div>
    </form>
    <details class="domain-help"><summary>Need help buying an address or sending the invitation?</summary>
      <p>If you still need to buy an address, buy it in your own account and return to this page. If you’re unsure which company to use or can’t find its invitation option, <a href="mailto:hello@yotion.co.uk">email Yotion</a> and we’ll help you with the next step.</p>
    </details>
  </section>`;
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("key") ?? "";
  if (!orderToken.test(token)) return unavailable();
  try {
    const order = await readOrder(token);
    if (!order) return unavailable();
    if (!order.submitted_at) return render(`<h1>Your website setup</h1><p>Send us your website details to get started.</p><a class="button customer-button" href="/order/setup?key=${token}">Continue website setup</a>`);

    const [itinerary, messages, setup, [handoff]] = await Promise.all([
      readItinerary(token, null), orderMessages(token, null),
      db().rpc("yotion_read_order_setup", { p_token: token }),
      readDomainHandoffs(token, null),
    ]);
    const details = setup.data?.[0]?.details;
    const school = typeof details?.school === "string" ? details.school : "";
    const instructor = typeof details?.instructor_name === "string" ? details.instructor_name : "";
    const tasks = itineraryTasks(itinerary.tasks, order.progress_status);
    const complete = tasks.filter(task => task.status === "complete").length + 2;
    const incomplete = tasks.filter(task => task.status !== "complete");
    const customerBlock = incomplete.find(task => task.status === "blocked" && task.owner === "customer");
    const active = incomplete.find(task => task.status === "active");
    const next = customerBlock ?? incomplete.find(task => task.status === "blocked") ?? active ?? incomplete[0];
    const pendingDomain = handoff && !handoff.live_hostname;
    const statusLabel = pendingDomain ? "Published for review" : next?.status === "blocked" ? next.owner === "customer" ? "Action needed from you" : "Yotion is resolving a blocker"
      : active ? "Happening now" : next ? "Coming up next" : "Launch complete";
    const icons: Record<keyof typeof itinerarySteps, CustomerIcon> = { prepare: "pen", review: "person", launch: "launch" };
    const taskDetail = (task: typeof tasks[number]) => task.note || task.help;
    const rows = tasks.map(task => `<li class="task${task.task === next?.task ? " is-next" : ""}">
      <div class="task-heading"><span class="task-icon">${customerIcon(task.status === "complete" ? "check" : task.status === "blocked" ? "alert" : icons[task.task])}</span>
      <div><h3>${task.title}</h3>${task.note || (task.task !== next?.task && task.status === "active") ? `<p class="state-note">${esc(taskDetail(task))}</p>` : ""}</div></div>
      <div class="meta"><span class="badge ${task.status}">${taskStatus[task.status]}</span>
      ${task.due_at ? `<span class="date-chip">${customerIcon("calendar")} Planned for ${plannedDateTime(task.due_at)}</span>` : task.status !== "complete" ? '<span class="date-chip subtle">Date to be confirmed</span>' : ""}
      ${task.updated_at ? `<span>${task.status === "complete" ? "Completed" : "Updated"} · ${orderDateTime(task.updated_at)}</span>` : ""}</div></li>`).join("");
    const milestone = (title: string, timestamp: string) => `<li class="task"><div class="task-heading"><span class="task-icon">${customerIcon("check")}</span><h3>${title}</h3></div>
      <div class="meta"><span class="badge complete">Complete</span><span class="date-chip">${customerIcon("calendar")} ${orderDateTime(timestamp)}</span></div></li>`;
    const updates = itinerary.updates.map(update => `<li><strong>${itinerarySteps[update.task].title} · ${taskStatus[update.status]}</strong>
      <br><time datetime="${esc(update.created_at)}">${orderDateTime(update.created_at)}</time>
      ${update.due_at ? `<p>Planned for ${plannedDateTime(update.due_at)}</p>` : ""}
      ${update.note ? `<p>${esc(update.note)}</p>` : ""}</li>`).join("");
    const sent = request.nextUrl.searchParams.has("sent");
    return render(`<div class="identity"><div>
      <p class="eyebrow">Website launch</p><h1>${esc(school || "Your driving school")}</h1>
      <p class="reference">${instructor ? `${esc(instructor)} · ` : ""}${orderPlan(order.plan)}</p></div></div>
      <section class="overview"><div class="overview-content">${next?.status === "blocked" ? `<span class="overview-icon">${customerIcon("alert")}</span>` : ""}
        <div><p class="eyebrow">${statusLabel}</p><h2>${pendingDomain ? handoff.invited_at ? "We’ll connect your website address" : "Connect your own website address" : next ? next.title : "Your website has launched"}</h2>
        <p>${pendingDomain ? "Your site is ready to review. The steps below show how to launch it on your own address." : next ? esc(taskDetail(next)) : "All launch tasks are complete."}</p></div></div>
        <div class="meter"><strong>${complete} of 5 tasks complete</strong><progress value="${complete}" max="5" aria-label="Launch tasks complete"></progress></div>
      </section>
      ${handoff ? domainPanel(handoff, token, request.nextUrl.searchParams.get("domain")) : ""}
      <section class="card"><h2>Launch timeline</h2><ol class="tasks">
        ${milestone("Payment confirmed", itinerary.paid_at)}
        ${milestone("Website details submitted", itinerary.submitted_at)}
        ${rows}</ol></section>
      <section class="card"><h2>Your photographs</h2><p>Add or manage photographs of you and your instructor car without changing your submitted website details.</p><a class="button customer-button" href="/order/setup/photographs?key=${encodeURIComponent(token)}">Add or manage photographs</a></section>
      <div class="updates">
        <details class="card"><summary>${customerIcon("clock")} Task updates <span class="subtle">(${itinerary.updates.length})</span></summary>
          ${updates ? `<ol class="activity">${updates}</ol>` : "<p>No task updates yet. Dates and status changes will appear here.</p>"}</details>
        <details class="card" id="messages"${sent ? " open" : ""}><summary>${customerIcon("message")} Messages <span class="subtle">(${messages.length})</span></summary>
          ${sent ? '<p role="status">Message sent.</p>' : ""}
          ${renderOrderMessages(messages,"You")}
          <details><summary>Write a message</summary>
            <form method="post" action="/order/progress?key=${token}"><label for="message">Message to Yotion</label><textarea id="message" name="message" maxlength="2000" required></textarea><button type="submit" class="customer-button">Send message</button></form>
          </details>
        </details>
      </div><details class="order-ref"><summary>Order reference</summary><p class="reference">${esc(order.order_reference)}</p></details>`);
  } catch {
    return failed();
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginPost(request)) return new Response("Forbidden", { status: 403 });
  const token = request.nextUrl.searchParams.get("key") ?? "";
  if (!orderToken.test(token)) return unavailable();
  const form = await request.formData();
  if (form.get("action") === "domain") {
    const hostname = String(form.get("hostname") ?? "").trim().toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
    const provider = String(form.get("dns-provider") ?? "").trim();
    const redirect = (result: string) => new Response(null, { status: 303, headers: {
      Location: `/order/progress?key=${token}&domain=${result}#domain`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
    } });
    if (!validCustomHostname(hostname) || !validCustomHostname("www." + hostname) || !provider || provider.length > 120) return redirect("invalid");
    try {
      const { data, error } = await db().rpc("yotion_save_order_domain_handoff", {
        p_token: token, p_hostname: hostname, p_dns_provider: provider, p_invited: form.has("invited"),
      });
      if (error) throw error;
      return data === true ? redirect("saved") : unavailable();
    } catch {
      return failed();
    }
  }
  const message = String(form.get("message") ?? "").trim();
  if (!message || message.length > 2000) return render("<h1>Check your message</h1><p>Enter a message of 2,000 characters or fewer.</p>", 400);
  try {
    if (!(await readOrder(token))?.submitted_at) return unavailable();
    await orderMessages(token, null, message);
    return new Response(null, { status: 303, headers: { Location: `/order/progress?key=${token}&sent=1#messages`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  } catch {
    return failed();
  }
}
