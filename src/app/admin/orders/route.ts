import { readDomainHandoffs, domainHandoffStatus } from "../../../lib/yotion-domain-handoff";
import {overviewMetrics,overviewNextAction,overviewFacts,overviewReadiness,overviewStyles} from "../../../lib/yotion-admin-overview";
import { sendAdminOrderEmail } from "../../../lib/yotion-admin-order-email";
import {createOrderWebsite,getOrderWebsite} from "../../../lib/yotion-website-repository";
import { customerWorkspaceShell ,orderWebsiteNavigation} from "../../../lib/yotion-admin-workspace";
import { ageLabel, overviewAction, overviewContent, queueOverview, queueOverviewStyles } from "../../../lib/yotion-admin-queue-overview";
import { adminIcon } from "../../../lib/yotion-admin-icons";
import { queueSearch, queueStyles } from "../../../lib/yotion-admin-queue";
import { adminShell } from "../../../lib/yotion-admin-shell";
import { itinerarySteps, itineraryTasks, readItinerary, taskOwner, taskStatus } from "../../../lib/yotion-order-itinerary";
import { validateCustomerFacts } from "../../../lib/yotion-customer-facts";
import { briefSections } from "../../../lib/yotion-website-brief";
import { orderMessages, renderOrderMessages } from "../../../lib/yotion-order-messages";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../lib/yotion-admin-csrf";
import { db } from "../../../lib/yotion-db";
import { sendOrderEmail } from "../../../lib/yotion-order-email";
import { escapeOrderHtml as esc, money, orderPlan, orderToken } from "../../../lib/yotion-order-progress";

export const dynamic = "force-dynamic";

function htmlResponse(body: string, status = 200) {
  return new Response(body, {
    status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY" },
  });
}

function render(body: string, status = 200) {
  return htmlResponse(adminShell({
    title: "Paid orders", section: "orders", body,
    styles: `${queueStyles}
  h1,h2,h3{margin:0;line-height:1.2;letter-spacing:-.025em}h2{font-size:1.3rem}h3{font-size:1.1rem}
  .admin-shell .admin-content.admin-content--orders{max-width:none;padding:0}
  .order-queue{min-width:0;padding:1.5rem clamp(1rem,1.8vw,2rem)}
  .order-queue .queue-header{margin-bottom:.85rem}
  .order-queue .admin-heading{font-size:clamp(1.75rem,3vw,2.25rem);font-weight:700}
  .order-queue .views{display:flex;gap:1.05rem;border-bottom:1px solid var(--yotion-line);margin-bottom:1.65rem}
  .views a{text-decoration:none;border-bottom:2px solid transparent;font-size:1.0625rem;color:var(--yotion-muted)}
  .views a[aria-current]{font-weight:700;color:var(--yotion-ink);border-color:var(--yotion-green)}
  .order-toolbar{display:flex;flex-wrap:wrap;gap:.75rem 1.4rem;align-items:center;margin:0 0 1.8rem}
  .order-toolbar form{display:flex;gap:.4rem;align-items:center;flex:0 1 20.75rem;min-width:0}
  .order-toolbar .queue-filters{margin:0;gap:.65rem}.order-toolbar .queue-filter{min-height:40px;font-size:1rem;padding-inline:.8rem}
  .order-toolbar .queue-filter.selected{background:var(--yotion-green);color:#fff;border-color:var(--yotion-green)}
  .order-toolbar .queue-search input{min-height:40px;border-color:#aeb9b5;border-radius:8px;font-size:1.0625rem}
  .order-search-button{position:absolute;clip-path:inset(50%)}
  .order-search-button:focus-visible{position:static;clip-path:none}
  ${queueOverviewStyles}
  .orders-table th:first-child{width:27%}.orders-table th:nth-child(2){width:22%}
  .orders-table th:nth-child(3){width:13%}.orders-table th:nth-child(4){width:19%}
  .orders-table th:nth-child(5){width:9%}.orders-table th:last-child{width:10%}
  @media(max-width:650px){.orders-table{min-width:25rem}}
  `,
  }), status);
}


const orderWorkspaceStyles = `
 .order-sections{display:grid;gap:16px;align-content:start;min-width:0}
 .order-sections .work-section{scroll-margin-top:calc(var(--admin-header-height) + 16px)}
 .order-sections .section-intro{color:var(--muted);font-size:13px;margin:0 0 16px}
 .order-sections .brief-grid dd{white-space:pre-wrap;font-weight:500}
 .brief-header{display:flex;align-items:center;gap:16px;padding:clamp(18px,3vw,30px);border:1px solid #d8e8de;border-radius:16px;background:linear-gradient(115deg,#e7f3eb,#f7faf8)}
 .brief-header h2{margin:0;font-size:clamp(22px,3vw,30px);font-weight:650;letter-spacing:-.035em}
 .brief-header p{margin:4px 0 0;color:var(--muted);overflow-wrap:anywhere}
 .brief-section-icon{display:grid;flex:none;place-items:center;width:38px;height:38px;border-radius:11px;background:#e8f3ed;color:var(--brand)}
 .brief-header .brief-section-icon{width:48px;height:48px;background:white}
 .brief-header .brief-section-icon svg{width:23px;height:23px}
 .submitted-brief{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,23rem),1fr));gap:16px;align-items:start;min-width:0}
 .submitted-brief .brief-card{min-width:0;padding:clamp(16px,2.3vw,24px)}
 .submitted-brief .brief-card-wide{grid-column:1/-1}
 .submitted-brief .brief-card-heading{display:flex;align-items:center;gap:11px;padding-bottom:14px;border-bottom:1px solid var(--line)}
 .submitted-brief .brief-card-heading h3{margin:0;font-size:16px;font-weight:650}
 .submitted-brief dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:16px 22px;margin:16px 0 0}
 .submitted-brief dl>div{min-width:0}
 .submitted-brief dl>.brief-long{grid-column:1/-1;padding:12px 16px;border-left:2px solid #c2ded0;border-radius:0 8px 8px 0;background:#f6faf7}
 .submitted-brief dt{color:var(--muted);font-size:12px;font-weight:600}
 .submitted-brief dd{margin:4px 0 0;max-width:68ch;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
 .order-sections .task-list{display:grid;gap:10px}
 .order-sections .task-list details{border:1px solid var(--line);border-radius:10px;padding:12px 14px}
 .order-sections .task-list summary{cursor:pointer;font-size:14px;font-weight:600;list-style:none;display:flex;align-items:center;gap:8px}
 .order-sections .task-list summary svg{width:17px;height:17px;flex:none;color:var(--brand)}
 .order-sections .task-list summary span{margin-left:auto;font-size:12px;font-weight:500;color:var(--muted);background:#edf1ee;padding:4px 8px;border-radius:20px}
 .order-sections .task-edit,.order-sections .reply{display:grid;gap:8px;margin:12px 0 0;min-width:0}
 .order-sections .task-edit{padding:14px;border:0;background:#f7f8f9;border-radius:8px;scroll-margin-top:calc(var(--admin-header-height) + 16px)}
 .order-sections .task-edit legend{font-size:13px;font-weight:500;padding:0 4px}
 .order-sections :is(select,input:not([type=hidden]),textarea){min-width:0;width:100%;border:1px solid var(--line);border-radius:8px;padding:10px;color:var(--ink);background:white;font:400 14px var(--yotion-font)}
 .order-sections textarea{min-height:100px;resize:vertical}
 .order-sections label{font-size:13px;font-weight:500;color:var(--ink)}
 .order-sections button{border:0;border-radius:9px;background:var(--brand);color:white;padding:10px 16px;font:600 13px var(--yotion-font);cursor:pointer;justify-self:start}
 .order-sections button:hover{filter:brightness(.95)}
 .order-sections .actions{display:flex;gap:8px;flex-wrap:wrap}.order-sections .actions:empty{display:none}
 .order-sections .order-messages{list-style:none;padding:0}.order-sections .order-messages li{border-bottom:1px solid var(--line);padding:12px 0}.order-sections .order-messages time{display:block;font-size:12px;color:var(--muted)}.order-sections .order-messages p{white-space:pre-wrap;overflow-wrap:anywhere}
 .order-sections .email-row{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--line)}.order-sections .email-row svg{width:18px;height:18px;color:var(--muted);flex:none}.order-sections .email-row strong{flex:1;font-size:13px;font-weight:500}.order-sections .email-row small{color:var(--muted)}.order-sections .email-row.sent svg{color:var(--brand)}
`;

const displayDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" });

const domainLabels: Record<string, string> = { owned: "Already owns a domain", register: "Needs to register one", help: "Would like help choosing one" };

export async function GET(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
  const { data, error } = await db().rpc("yotion_admin_paid_orders");
  if (error) return render("<h1>Paid orders</h1><p>Paid orders could not be loaded.</p>", 503);
  const result = request.nextUrl.searchParams.get("result");
  const message = result === "message" ? "Reply posted." : result === "updated" ? "Task updated." : result === "email"
    ? "Email retry processed. Check the email status below." : result === "failed" ? "The update did not complete. Please try again." : "";
  const isTest = (order: Record<string, unknown>) => String(order.stripe_session_id).startsWith("cs_test_");
  const viewTest = request.nextUrl.searchParams.get("view") === "test";
  const reconciliation=await db().rpc("yotion_admin_conversion_failures");
  const failures=Array.isArray(reconciliation.data)?reconciliation.data.filter((f:Record<string,unknown>)=>f.live_mode===!viewTest):[];
  const reconciliationPanel=reconciliation.error?'<section class="queue-panel"><h2>Payment reconciliation unavailable</h2><p>Check Stripe webhook delivery before processing orders.</p></section>':failures.length?`<section class="queue-panel"><h2>Payments requiring reconciliation (${failures.length})</h2><p>Stripe has reported paid conversions that could not be associated with a demonstration. Investigate before creating another order or requesting payment again.</p><div class="table-scroll"><table><thead><tr><th>Checkout session</th><th>Plan</th><th>Paid</th><th>Failure</th><th>Attempts</th></tr></thead><tbody>${failures.map((f:Record<string,unknown>)=>`<tr><td style="overflow-wrap:anywhere">${esc(f.stripe_session_id)}</td><td>${esc(orderPlan(String(f.plan)))}</td><td>${money(Number(f.amount_paid))}</td><td>${esc(f.failure_reason)}</td><td>${esc(f.attempts)}</td></tr>`).join("")}</tbody></table></div><p><a href="https://dashboard.stripe.com/${viewTest?"test/":""}payments">Open Stripe payments</a></p></section>`:"";

  const expanded = request.nextUrl.searchParams.get("order");
  const overview = request.nextUrl.searchParams.get("overview");
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  const requested = request.nextUrl.searchParams.get("filter");
  const filter = requested === "action" || requested === "waiting" || requested === "domain" || requested === "launched" ? requested : "all";
  const queueUrl = (selection: string, test = viewTest, search = query) => {
    const params = new URLSearchParams();
    if (test) params.set("view", "test");
    if (selection !== "all") params.set("filter", selection);
    if (search) params.set("q", search);
    return "/admin/orders" + (params.size ? "?" + params : "");
  };
  const orders = ((data ?? []) as Record<string, unknown>[]).filter(order => isTest(order) === viewTest);
  const handoffs = await readDomainHandoffs(null, orders.map(order => String(order.order_reference))).catch(() => null);
  const handoffByOrder = new Map(handoffs?.map(handoff => [handoff.order_reference, handoff]));
  const orderRows = await Promise.all(orders
    .map(async (order: Record<string, unknown>) => {
    const reference = String(order.order_reference);
    const submitted = Boolean(order.submitted_at);
    const handoff = handoffByOrder.get(reference);
    const {data: adminEmailRows,error: adminEmailError}=await db().rpc("yotion_admin_order_email",{p_session:order.stripe_session_id,p_token:null});
    const adminEmail=adminEmailRows?.[0];
    const adminOrderSent=Boolean(adminEmail?.admin_order_sent_at);
    const adminSubmissionSent=Boolean(adminEmail?.admin_submission_sent_at);
    const adminStatusUnknown=Boolean(adminEmailError);
    const details = (order.details ?? {}) as Record<string, unknown>;
    const facts = validateCustomerFacts(details.customerFacts) ? details.customerFacts : null;
    const briefLabels: Record<string,string> = {
      school_intro:"About the school",instructor_name:"Instructor name",contact_preference:"Contact preferences",
      branding:"Branding notes",reviews:"Submitted reviews",notes:"Additional notes",
    };
    const briefIcons: Record<string,Parameters<typeof adminIcon>[0]> = {
      school:"layout",instructor:"brief",teaching:"clock",contact:"mail",branding:"globe",extras:"message",
    };
    const summary = briefSections.map(section => {
      const items = section.fields.filter(field => details[field.key]).map(field => ({
        label:briefLabels[field.key]??field.label,value:details[field.key],wide:field.multiline,
      }));
      if(section.id==="branding"){
        if(facts?.brandColour)items.unshift({label:"Requested colour",value:facts.brandColour.name+(facts.brandColour.hex?" ("+facts.brandColour.hex+")":""),wide:false});
        if(details.domain_status)items.push({label:"Domain plans",value:domainLabels[String(details.domain_status)]??details.domain_status,wide:false});
      }
      if(section.id==="teaching"&&facts?.workingHours){
        const hours=facts.workingHours.filter(day=>day.isWorkingDay).map(day=>day.day[0].toUpperCase()+day.day.slice(1)+": "+day.startTime+"–"+day.endTime);
        items.push({label:"Weekly teaching hours",value:hours.join("\n")||"No teaching days selected",wide:true});
      }
      return items.length ? `<section class="panel brief-card${section.id==="school"||section.id==="teaching"?" brief-card-wide":""}"><header class="brief-card-heading"><span class="brief-section-icon">${adminIcon(briefIcons[section.id]??"brief")}</span><h3>${esc(section.title)}</h3></header><dl>${items.map(item=>`<div${item.wide?' class="brief-long"':""}><dt>${esc(item.label)}</dt><dd>${esc(item.value)}</dd></div>`).join("")}</dl></section>` : "";
    }).join("");
    const itinerary = submitted ? await readItinerary(null, String(order.order_reference)) : null;
    const tasks = itinerary ? itineraryTasks(itinerary.tasks, order.progress_status) : [];
    const stage = !submitted ? "Awaiting details" : tasks.some(task => task.status === "blocked") ? "Blocked" :
      tasks.every(task => task.status === "complete") ? "Launched" : tasks.some(task => task.task === "review" && task.status === "active") ?
        "Ready for review" : tasks.some(task => task.status === "active") ? "In progress" : "Details received";
    const stageClass = stage === "Launched" ? "launched" : !submitted ? "wait" : "";
    const next = tasks.find(task => task.status === "blocked") ?? tasks.find(task => task.status === "active") ?? tasks.find(task => task.status !== "complete");
    const controls = itinerary ? `<div class="task-list">
      ${tasks.map(task => {
        const id = `${esc(reference)}-${task.task}`;
        return `<details${task === next ? " open" : ""}><summary>${adminIcon(task.status==="complete"?"check":"circle")}${esc(task.title)} <span>${esc(taskStatus[task.status])}</span></summary>
          <form method="post"><input type="hidden" name="reference" value="${esc(reference)}"><input type="hidden" name="task" value="${task.task}">
          <fieldset class="task-edit" id="task-${task.task}"><legend>${task.title}</legend>
          <label for="status-${id}">Status</label><select id="status-${id}" name="status">
          ${Object.entries(taskStatus).map(([key,label]) => `<option value="${key}"${task.status === key ? " selected" : ""}>${label}</option>`).join("")}</select>
          <label for="owner-${id}">Owner</label><select id="owner-${id}" name="owner">
          ${Object.entries(taskOwner).map(([key,label]) => `<option value="${key}"${task.owner === key ? " selected" : ""}>${key === "customer" ? "Customer" : label}</option>`).join("")}</select>
          <label for="date-${id}">Planned date and time (UK)</label><input id="date-${id}" name="due" type="datetime-local" value="${esc(task.due_at?.slice(0,16))}">
          <label for="note-${id}">Customer-facing update or blocker reason</label><textarea id="note-${id}" name="note" maxlength="1500">${esc(task.note)}</textarea>
          <button name="action" value="task">Save task</button></fieldset></form></details>`;
      }).join("")}</div>` : "";
    const retries = `<form method="post" class="actions"><input type="hidden" name="reference" value="${esc(reference)}">
      ${order.welcome_sent_at ? "" : '<button name="action" value="welcome">Retry welcome email</button>'}
      ${submitted && !order.progress_sent_at ? '<button name="action" value="progress">Retry progress email</button>' : ""}
      ${!adminOrderSent && !adminStatusUnknown ? '<button name="action" value="admin-order">Retry administrator order email</button>' : ""}
      ${submitted && !adminSubmissionSent && !adminStatusUnknown ? '<button name="action" value="admin-submission">Retry administrator submission email</button>' : ""}</form>`;
    const reply = submitted ? `<form method="post" class="reply"><input type="hidden" name="reference" value="${esc(reference)}">
      <label for="message-${esc(reference)}">Reply to customer</label>
      <textarea id="message-${esc(reference)}" name="message" maxlength="2000" required></textarea>
      <button name="action" value="message">Post reply</button></form>` : "";
    const date = new Date(String(order.created_at ?? ""));
    const when = Number.isNaN(date.getTime()) ? "—" : displayDate.format(date);
    const missingEmail = !order.welcome_sent_at || adminStatusUnknown || !adminOrderSent || (submitted && (!order.progress_sent_at || !adminSubmissionSent));
    const priority = stage === "Blocked" ? 0 : missingEmail || stage === "Details received" ? 1 : stage === "Launched" ? 4 : submitted ? 2 : 3;
    const group = stage === "Launched" && !missingEmail ? "launched" :
      priority <= 1 ? "action" : !submitted ? "waiting" : "active";
    const searchText = [details.school, handoff?.hostname, handoff?.live_hostname, order.customer_email, order.order_reference, orderPlan(String(order.plan))].join(" ").toLowerCase();
    return { reference, handoff, priority, group, searchText, stage, stageClass: group === "action" ? "blocked" : stageClass, missingEmail, when,
      schoolName: String(details.school || "School name pending"),
      contact: String(details.instructor_name || ""), contactEmail: String(order.customer_email || "Email not supplied"),
      location: String(details.areas || (submitted ? "Not supplied" : "Awaiting website brief")),
      placedAt: Number.isNaN(date.getTime()) ? undefined : date.getTime(),
      tasks,
      school: esc(details.school || "School name pending"), email: esc(order.customer_email),
      plan: orderPlan(String(order.plan)), amount: money(Number(order.amount_paid)), submitted,
      summary, controls, reply, retries,
      welcomeSent: Boolean(order.welcome_sent_at), progressSent: Boolean(order.progress_sent_at), adminOrderSent, adminSubmissionSent, adminStatusUnknown,
      next,
    };
  }));
  const visible = orderRows.filter(row => (filter === "all" || (filter === "domain" ? row.handoff && !row.handoff.live_hostname : row.group === filter && !(filter === "launched" && row.handoff && !row.handoff.live_hostname))) && row.searchText.includes(query.toLowerCase()))
    .sort((a,b) => a.priority - b.priority);
  const selected = (expanded ? orderRows : visible).find(row => row.reference === (expanded ?? overview));
  const back = esc(queueUrl(filter));
  const orderUrl = (reference: string, destination: "overview" | "order") => {
    const href = new URL(queueUrl(filter), request.url);
    href.searchParams.set(destination, reference);
    return esc(href.pathname + href.search);
  };
  const workspaceUrl = (reference: string, section: string, anchor = "") => {
    const url = new URL(queueUrl(filter), request.url);
    url.searchParams.set("order", reference);
    if (section !== "overview") url.searchParams.set("section", section);
    return url.pathname + url.search + anchor;
  };
  const summaryStatus = (row: typeof orderRows[number]) => row.handoff ? domainHandoffStatus(row.handoff) : row.stageClass === "blocked" ? "Needs attention" : row.stage;
  if (expanded) {
    if (!selected) return render(`<section class="order-workspace"><h1>Order unavailable</h1><a href="${back}">Back to paid orders</a></section>`, 404);
    const sections = [["overview","Overview"], ["brief","Website brief"], ["tasks","Launch tasks"],
      ["messages","Messages"], ["email","Email delivery"], ["website","Website management"]] as const;
    const active = sections.find(([key]) => key === request.nextUrl.searchParams.get("section"))?.[0] ?? "overview";
    const next = selected.next;
    const messages = active === "messages" && selected.submitted
      ? renderOrderMessages(await orderMessages(null, selected.reference), "Customer") : "";
    const website = await getOrderWebsite(selected.reference);
    const origin = await db().rpc("yotion_admin_order_conversion",{p_reference:selected.reference});
    const converted = typeof origin.data==="string" && orderToken.test(origin.data);
    const conversionPanel = converted ? `<section class="panel"><h2>Converted demonstration</h2><p>The existing website has been retained. The customer setup starts with their previously supplied facts; check the submitted brief against the website before launch.</p><ul><li>Confirm actual working hours or omit the example schedule.</li><li>Replace or remove illustrative instructor biography and learner reviews.</li><li>Confirm public enquiry details, lesson prices, teaching areas and branding.</li><li>Review FAQ and Assistant answers against confirmed information and subscription entitlement.</li></ul><div class="actions"><a class="button" href="/admin/requests/${esc(origin.data)}/workspace">Original demonstration</a>${website?`<a class="button" href="/admin/websites/${esc(website.id)}/website">Review retained website</a>`:""}</div></section>` : origin.error ? '<section class="panel"><p>Order origin could not be verified.</p></section>' : "";

    const milestones = [{label:"Payment received",done:true},{label:"Customer brief submitted",done:selected.submitted},{label:"Website draft created",done:!!website},{label:"Website configuration initialised",done:!!website?.config}];
    const content = {
      website: `<section class="panel"><h2>Website management</h2>${website ? `<p>${esc(website.school_name)} · ${esc(website.status)}</p><a class="button" href="/admin/websites/${esc(website.id)}">Open website workspace</a>` : selected.submitted ? `<form method="post"><input type="hidden" name="reference" value="${esc(selected.reference)}"><button name="action" value="create-website">Create website draft</button></form>` : "<p>Awaiting customer website brief.</p>"}</section>`,
      overview: `<div class="request-overview">${conversionPanel}
        ${overviewMetrics([{icon:"brief",label:"Website status",value:website?.status==="published"?(converted?"Demo visible — launch not confirmed":"Published"):website?"Draft":"Pending",detail:website?.config?"Configuration initialised":"Configuration pending"},{icon:"check",label:"Readiness",value:Math.round(milestones.filter(t=>t.done).length/milestones.length*100)+"%",detail:milestones.filter(t=>t.done).length+" of "+milestones.length+" milestones"},{icon:"clock",label:"Order age",value:ageLabel(selected.placedAt),detail:"Placed "+selected.when}])}
        ${overviewNextAction(next?next.title:selected.submitted?(website?"Launch tasks complete":"Create website draft"):"Awaiting website details",next?.note||(!selected.submitted?"The customer needs to complete their website setup form before website preparation can begin.":website?"Review website content and launch readiness.":"Create a private website draft using the supplied customer details."),next?`<a class="button" href="${esc(workspaceUrl(selected.reference,"tasks","#task-"+next.task))}">Open task ${adminIcon("chevron")}</a>`:selected.submitted&&!website?`<a class="button" href="${esc(workspaceUrl(selected.reference,"website"))}">Manage website draft</a>`:`<a class="button" href="${esc(workspaceUrl(selected.reference,selected.submitted?"tasks":"brief"))}">${selected.submitted?"Review launch tasks":"View customer brief"}</a>`)}
        <div class="grid"><div class="overview-main"><section class="panel"><h2>Order at a glance</h2>${overviewFacts([["Plan",selected.plan],["Paid",selected.amount],["Placed",selected.when],["Email",selected.contactEmail],["Teaching area",selected.location],["Reference",selected.reference]])}</section><section class="panel"><h2>Customer brief</h2><p class="muted">${selected.submitted?"Website details received. Review the supplied information before preparing the website.":"Awaiting submission of website details."}</p><a href="${esc(workspaceUrl(selected.reference,"brief"))}">View customer brief</a></section></div><aside class="overview-main">${overviewReadiness("Website readiness",milestones.map((t,i)=>({...t,url:workspaceUrl(selected.reference,i===0?"overview":i===1?"brief":"website")})),`<p><a href="${esc(workspaceUrl(selected.reference,"tasks"))}">Review launch tasks</a></p>`)}</aside></div></div>`,
      brief: `${conversionPanel}<section class="brief-header work-section"><span class="brief-section-icon">${adminIcon("brief")}</span><div><h2>Customer brief</h2><p>${selected.submitted?esc(selected.schoolName):"Awaiting website details from the customer."}</p></div></section>${selected.summary ? `<div class="submitted-brief">${selected.summary}</div>` : "<section class=panel><p class=muted>Website details will appear here once supplied by the customer.</p></section>"}`,
      tasks: `<section class="panel work-section"><h2>Launch tasks</h2>${selected.controls || "<p class=muted>Launch tasks are available after the customer submits their website details.</p>"}</section>`,
      messages: `<section class="panel work-section"><h2>Messages</h2>${selected.reply ? messages + selected.reply : "<p class=muted>Messaging opens after the customer submits their website details.</p>"}</section>`,
      email: `<section class="panel work-section"><h2>Email delivery</h2><dl class="meta">
        <dt>Customer welcome</dt><dd>${selected.welcomeSent ? "Sent" : "Not sent"}</dd>
        <dt>Customer submission confirmation</dt><dd>${selected.progressSent ? "Sent" : selected.submitted ? "Not sent" : "Waiting for website details"}</dd>
        <dt>Administrator order notification</dt><dd>${selected.adminStatusUnknown ? "Status unavailable" : selected.adminOrderSent ? "Sent" : "Not sent"}</dd>
        <dt>Administrator submission notification</dt><dd>${selected.adminStatusUnknown ? "Status unavailable" : selected.adminSubmissionSent ? "Sent" : selected.submitted ? "Not sent" : "Waiting for website details"}</dd></dl>${selected.retries}</section>`,
    };
    const body = `${message ? `<p class="queue-notice" role="status">${message}</p>` : ""}${active==="overview"?content[active]:`<div class="order-sections">${content[active]}</div>`}`;
    return htmlResponse(customerWorkspaceShell({
      id: selected.reference,
      school: selected.schoolName,
      active,
      status: summaryStatus(selected),
      navigation: orderWebsiteNavigation(selected.reference,website?.id,viewTest),
      body,
      styles: orderWorkspaceStyles+overviewStyles,
    }));
  }
  const rowHtml = visible.map((row, index) => {
    const href = orderUrl(row.reference, "overview");
    return `<tr${row === selected ? ' class="selected"' : ""}>
      <td><a class="order-name" href="${href}" data-overview="${index}">${row.school}</a></td>
      <td>${row.plan}</td><td class="amount">${row.amount}</td>
      <td><span class="badge ${row.handoff && !row.handoff.live_hostname ? "wait" : row.stageClass}">${summaryStatus(row)}</span>
        ${row.handoff && !row.handoff.live_hostname ? `<br><a href="/admin/websites/${esc(row.handoff.website_id)}/publishing#domain-handoff">Publishing</a>` : ""}</td>
      <td><span title="${row.when}">${esc(ageLabel(row.placedAt))}</span></td>
      <td class="row-action">${overviewAction(href, row.schoolName, index, row === selected)} <a class="queue-link" href="${esc(workspaceUrl(row.reference,"overview"))}" title="Open workspace" aria-label="Open workspace for ${esc(row.schoolName)}">${adminIcon("chevron")}</a></td></tr>`;
  }).join("");
  const detail = queueOverview(visible.map(row => {
    const workspace = orderUrl(row.reference, "order");
    return overviewContent({
      title: row.schoolName, contact: row.contact || row.contactEmail, backupContact: row.contact ? row.contactEmail : undefined,
      status: summaryStatus(row), tone: row.stageClass,
      placedAt: row.placedAt,
      facts: [["Order", `${row.plan} · ${row.amount} paid`], ["Placed on", row.when], ["Teaching area", row.location]],
      checklist: [
        { href: esc(workspaceUrl(row.reference, "brief")), label: "Receive website brief", status: row.submitted ? "Complete" : "Awaiting customer", tone: row.submitted ? "complete" : "pending" },
        ...(row.tasks.length ? row.tasks : Object.entries(itinerarySteps).map(([task, step]) => ({
          task, title: step.title, status: "upcoming" as const,
        }))).map(task => ({
          href: esc(workspaceUrl(row.reference, "tasks", row.tasks.length ? "#task-" + task.task : "")),
          label: task.title, status: taskStatus[task.status], tone: task.status === "complete" || task.status === "blocked" ? task.status : "pending" as const,
        })),
      ],
      shortcuts: [
        ...(row.submitted ? [{ href: esc(workspaceUrl(row.reference, "messages")), label: "Messages", icon: "message" as const }] : []),
        { href: esc(workspaceUrl(row.reference, "email")), label: row.missingEmail ? "Review email delivery" : "Email delivery", icon: "mail" },
      ],
      workspace, back,
    });
  }), selected ? visible.indexOf(selected) : -1);
  const filters = [
    { key: "all", label: "All" },
    { key: "action", label: "Needs attention" },
    { key: "waiting", label: "Awaiting details" },
    { key: "domain", label: "Domain setup pending" },
  ];
  if (filter === "launched") filters.push({ key: "launched", label: "Launched" });
  return render(`<section class="order-queue" aria-labelledby="paid-orders-title">
    <div class="queue-header"><h1 class="admin-heading" id="paid-orders-title">Paid orders</h1></div>
    <nav class="views" aria-label="Order views">
      <a href="${esc(queueUrl("all", false, ""))}"${!viewTest ? ' aria-current="page"' : ""}>Orders</a>
      <a href="${esc(queueUrl("all", true, ""))}"${viewTest ? ' aria-current="page"' : ""}>Test orders</a>
    </nav>
    <div class="order-toolbar"><form method="get" action="/admin/orders">
      ${viewTest ? '<input type="hidden" name="view" value="test">' : ""}${filter === "all" ? "" : `<input type="hidden" name="filter" value="${filter}">`}
      ${queueSearch("Search orders", query, "Search orders")}<button class="queue-link order-search-button" type="submit">Search</button>
    </form><nav class="queue-filters" aria-label="Filter orders">${filters.map(item =>
      `<a href="${esc(queueUrl(item.key))}" class="queue-filter${item.key === filter ? " selected" : ""}"${item.key === filter ? ' aria-current="true"' : ""}>${item.label}</a>`).join("")}</nav></div>
    ${message ? `<p class="queue-notice" role="status">${message}</p>` : ""}
    ${reconciliationPanel}
    ${handoffs ? "" : '<p role="status">Domain setup statuses are unavailable. Reload to try again.</p>'}
    ${rowHtml ? `<div class="table-scroll"><table class="orders-table" aria-label="${viewTest ? "Test orders" : "Customer orders"}">
      <thead><tr><th scope="col">Driving school</th><th scope="col">Plan</th><th scope="col" class="amount">Paid</th><th scope="col">Status</th><th scope="col">Age</th><th scope="col" class="row-action">Actions</th></tr></thead>
      <tbody>${rowHtml}</tbody></table></div>` :
      `<div class="queue-panel queue-empty"><h2>${orderRows.length ? "No matching orders" : viewTest ? "No test orders yet" : "No paid orders yet"}</h2>
      <p>${orderRows.length ? `<a href="${esc(queueUrl("all",viewTest,""))}">Clear search and filters</a>` : viewTest ? "Stripe test purchases will appear here." : "Customer purchases appear here as soon as Stripe confirms payment."}</p></div>`}
  </section>${detail}`);

}

export async function POST(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url), 303);
  if (!isSameOriginPost(request)) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const reference = String(form.get("reference") ?? "");
  const action = form.get("action");
  if (!orderToken.test(reference)) return new Response("Invalid order", { status: 400 });
  let result = "failed";
  try {
    const client = db();
    if(action === "create-website"){await createOrderWebsite(reference);result="updated";} else if (action === "task") {
      const task = String(form.get("task") ?? "");
      const status = String(form.get("status") ?? "");
      const owner = String(form.get("owner") ?? "");
      const due = String(form.get("due") ?? "");
      const note = String(form.get("note") ?? "").trim();
      if (!Object.hasOwn(itinerarySteps, task) || !Object.hasOwn(taskStatus, status) ||
          !Object.hasOwn(taskOwner, owner) || (due && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(due)) ||
          note.length > 1500 || (status === "blocked" && !note)) {
        return render('<p>Check the task details. A blocked task needs a customer-facing reason.</p><a href="/admin/orders">Back to paid orders</a>', 400);
      }
      const { data, error } = await client.rpc("yotion_update_order_task", {
        p_reference: reference, p_task: task, p_status: status, p_owner: owner, p_due_at: due || null, p_note: note,
      });
      if (error || !data) throw new Error("Task update failed");
      result = "updated";
    } else if (action === "message") {
      const message = String(form.get("message") ?? "").trim();
      if (!message || message.length > 2000) return render("<p>Enter a message of 2,000 characters or fewer.</p>", 400);
      if (!(await orderMessages(null, reference, message)).length) throw new Error("Order unavailable");
      result = "message";
    } else if (action === "welcome" || action === "progress" || action === "admin-order" || action === "admin-submission") {
      const { data, error } = await client.rpc("yotion_admin_paid_orders");
      const order = data?.find((row: { order_reference: string }) => row.order_reference === reference);
      if (error || !order) throw new Error("Order not found");
      if (action === "admin-order" || action === "admin-submission") {
        await sendAdminOrderEmail(action === "admin-order" ? "order" : "submission", { session: order.stripe_session_id });
      } else await sendOrderEmail(action, { session: order.stripe_session_id });
      result = "email";
    } else {
      return new Response("Invalid action", { status: 400 });
    }
  } catch {
    console.error("Yotion order admin action failed");
  }
  const destination = new URL("/admin/orders", request.url);
  destination.searchParams.set("result", result);
  destination.searchParams.set("order", reference);
  for (const key of ["view", "filter", "q"]) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) destination.searchParams.set(key, value.slice(0, 100));
  }
  destination.searchParams.set("section", action === "create-website" ? "website" : action === "task" ? "tasks" : action === "message" ? "messages" : "email");
  if (action === "task") destination.hash = "task-" + String(form.get("task"));
  return NextResponse.redirect(destination, 303);
}
