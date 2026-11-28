import { adminIcon } from "../../../lib/yotion-admin-icons";
import { queueFilters, queueSearch, queueStyles } from "../../../lib/yotion-admin-queue";
import { adminShell } from "../../../lib/yotion-admin-shell";
import { itinerarySteps, itineraryTasks, readItinerary, taskOwner, taskStatus } from "../../../lib/yotion-order-itinerary";
import { briefSections } from "../../../lib/yotion-website-brief";
import { orderMessages, renderOrderMessages } from "../../../lib/yotion-order-messages";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../lib/yotion-admin-csrf";
import { db } from "../../../lib/yotion-db";
import { sendOrderEmail } from "../../../lib/yotion-order-email";
import { escapeOrderHtml as esc, money, orderPlan, orderToken } from "../../../lib/yotion-order-progress";

export const dynamic = "force-dynamic";

function render(body: string, status = 200) {
  return new Response(adminShell({
    title: "Paid orders", section: "orders", body,
    styles: `${queueStyles}
  h1,h2,h3{margin:0;line-height:1.2;letter-spacing:-.025em}h2{font-size:1.3rem}h3{font-size:1.1rem}
  .admin-shell .admin-content.admin-content--orders{max-width:none;padding:0}
  .order-workspace{display:grid;grid-template-columns:minmax(0,1fr) minmax(17rem,22rem);min-height:calc(100vh - 56px)}
  .order-workspace:not(:has(.order-detail)){grid-template-columns:minmax(0,1fr)}
  .order-queue{min-width:0;padding:clamp(1rem,2.6vw,2rem)}
  .order-queue .queue-header{margin-bottom:.65rem}
  .order-queue .admin-heading{font-size:clamp(1.7rem,3vw,2.15rem);font-weight:700}
  .order-queue .views{display:flex;gap:1.05rem;border-bottom:1px solid var(--yotion-line);margin-bottom:.95rem}
  .views a{text-decoration:none;border-bottom:2px solid transparent;font-size:.94rem;color:var(--yotion-muted)}
  .views a[aria-current]{font-weight:700;color:var(--yotion-ink);border-color:var(--yotion-green)}
  .order-toolbar{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin:0 0 .85rem}
  .order-toolbar form{display:flex;gap:.4rem;align-items:center;flex:1 1 13rem;min-width:0}
  .order-toolbar .queue-filters{margin:0;gap:.3rem}.order-toolbar .queue-filter{min-height:34px;font-size:.82rem}
  .order-toolbar .queue-link{min-height:38px}
  .table-scroll{overflow-x:auto}
  .orders-table{width:100%;min-width:33rem;border-collapse:collapse;text-align:left;table-layout:fixed;font-size:.91rem}
  .orders-table :is(th,td){border-block-end:1px solid var(--yotion-line);padding:.65rem .6rem;vertical-align:middle;overflow-wrap:anywhere}
  .orders-table th{border-block-start:1px solid var(--yotion-line);font-size:.85rem;font-weight:700}
  .orders-table th:first-child{width:32%}.orders-table th:nth-child(2){width:23%}.orders-table th:nth-child(3){width:13%}.orders-table th:last-child{width:32%}
  .orders-table .amount{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
  .orders-table tr.selected{background:#e9f2e5}.orders-table tr.selected td:first-child{box-shadow:inset 3px 0 var(--yotion-green)}
  .orders-table tbody tr:hover{background:#f4f8f0}.orders-table tbody tr.selected:hover{background:#e9f2e5}
  .order-name{color:var(--yotion-ink);text-decoration:none;font-weight:700}.order-name:hover{text-decoration:underline}
  .badge{display:inline-block;width:fit-content;padding:.17rem .47rem;border-radius:999px;font-size:.8rem;font-weight:700;background:#eaf0e8;color:#274a3b}
  .badge.wait{background:#f6efdc;color:#613d14}.badge.blocked{background:#fae6e1;color:#792f23}
  .order-queue .queue-count{margin:.6rem .6rem 0}
  .order-detail{scroll-margin-top:56px;background:#f3f7ef;border-left:1px solid var(--yotion-line);padding:clamp(1rem,2.4vw,1.65rem);min-width:0}
  .order-detail h2{font-size:1.5rem;font-weight:700;overflow-wrap:anywhere}
  .order-detail h3{font-size:.94rem;font-weight:700;margin:0 0 .4rem}
  .order-detail dl{margin:.6rem 0}.order-detail dt{font-weight:700;font-size:.85rem}.order-detail dd{margin:0 0 .55rem;overflow-wrap:anywhere;white-space:pre-wrap}
  .detail-summary{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:.65rem;align-items:baseline}
  .detail-summary dt{color:var(--yotion-muted)}.detail-summary dd{margin:0}
  .detail-next,.detail-section{border-top:1px solid var(--yotion-line);margin-top:1rem;padding-top:.85rem}
  .detail-next p{margin:.25rem 0 .7rem;overflow-wrap:anywhere}
  .detail-next h3,.detail-next .queue-link{display:flex;align-items:center;gap:.4rem}.detail-next svg{flex:none}
  .detail-section details{margin:.6rem 0}.detail-section summary{cursor:pointer;font-weight:700;font-size:.9rem}
  .detail-section p{overflow-wrap:anywhere}.metadata{color:var(--yotion-muted);font-size:.84rem;overflow-wrap:anywhere}
  .actions{display:flex;gap:.5rem;flex-wrap:wrap}.actions:empty{display:none}
  button{padding:.45rem .75rem;border:1px solid var(--yotion-green);border-radius:6px;color:white;background:var(--yotion-green);font:400 15px var(--yotion-font)}
  button:hover{filter:brightness(.93)}
  .task-edit,.reply{display:grid;gap:.4rem;margin:.65rem 0}.task-edit{border:1px solid var(--yotion-line);border-radius:6px}
  .task-edit legend{font-weight:700}.task-edit button,.reply button{justify-self:start;margin-top:.25rem}
  select,input,textarea{min-width:0;width:100%;border:1px solid #8ba295;border-radius:5px;padding:.45rem;color:var(--yotion-ink);background:#fff}
  textarea{min-height:5rem;resize:vertical}.reply label,.task-edit label{font-size:.9rem}
  .order-messages{list-style:none;padding:0}.order-messages li{border-bottom:1px solid var(--yotion-line);padding:.55rem 0}.order-messages time{display:block;font-size:.85rem;color:var(--yotion-muted)}.order-messages p{white-space:pre-wrap;overflow-wrap:anywhere}
  @media(max-width:1090px){.order-workspace{grid-template-columns:1fr}.order-detail{border-left:0;border-top:1px solid var(--yotion-line)}}
  `,
  }), {
    status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY" },
  });
}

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
  const expanded = request.nextUrl.searchParams.get("order");
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  const requested = request.nextUrl.searchParams.get("filter");
  const filter = requested === "action" || requested === "waiting" || requested === "launched" ? requested : "all";
  const queueUrl = (selection: string, test = viewTest, search = query) => {
    const params = new URLSearchParams();
    if (test) params.set("view", "test");
    if (selection !== "all") params.set("filter", selection);
    if (search) params.set("q", search);
    return "/admin/orders" + (params.size ? "?" + params : "");
  };
  const testCount = (data ?? []).filter(isTest).length;
  const liveCount = (data ?? []).length - testCount;
  const orderRows = await Promise.all((data ?? []).filter((order: Record<string, unknown>) => isTest(order) === viewTest)
    .map(async (order: Record<string, unknown>) => {
    const reference = String(order.order_reference);
    const submitted = Boolean(order.submitted_at);
    const details = (order.details ?? {}) as Record<string, unknown>;
    const summary = briefSections.map(section => {
      const items = section.fields.filter(field => details[field.key]).map(field =>
        `<dt>${field.label}</dt><dd>${esc(details[field.key])}</dd>`).join("");
      const domain = section.id === "branding" && details.domain_status
        ? `<dt>Domain plans</dt><dd>${esc(domainLabels[String(details.domain_status)] ?? details.domain_status)}</dd>` : "";
      return items || domain ? `<details><summary>${section.title}</summary><dl>${items}${domain}</dl></details>` : "";
    }).join("");
    const itinerary = submitted ? await readItinerary(null, String(order.order_reference)) : null;
    const tasks = itinerary ? itineraryTasks(itinerary.tasks, order.progress_status) : [];
    const stage = !submitted ? "Awaiting details" : tasks.some(task => task.status === "blocked") ? "Blocked" :
      tasks.every(task => task.status === "complete") ? "Launched" : tasks.some(task => task.task === "review" && task.status === "active") ?
        "Ready for review" : tasks.some(task => task.status === "active") ? "In progress" : "Details received";
    const stageClass = stage === "Blocked" ? "blocked" : !submitted ? "wait" : "";
    const controls = itinerary ? `<details><summary>Launch tasks</summary>
      ${tasks.map(task => {
        const id = `${reference}-${task.task}`;
        return `<form method="post"><input type="hidden" name="reference" value="${reference}"><input type="hidden" name="task" value="${task.task}">
          <fieldset class="task-edit"><legend>${task.title}</legend>
          <label for="status-${id}">Status</label><select id="status-${id}" name="status">
          ${Object.entries(taskStatus).map(([key,label]) => `<option value="${key}"${task.status === key ? " selected" : ""}>${label}</option>`).join("")}</select>
          <label for="owner-${id}">Owner</label><select id="owner-${id}" name="owner">
          ${Object.entries(taskOwner).map(([key,label]) => `<option value="${key}"${task.owner === key ? " selected" : ""}>${key === "customer" ? "Customer" : label}</option>`).join("")}</select>
          <label for="date-${id}">Planned date and time (UK)</label><input id="date-${id}" name="due" type="datetime-local" value="${esc(task.due_at?.slice(0,16))}">
          <label for="note-${id}">Customer-facing update or blocker reason</label><textarea id="note-${id}" name="note" maxlength="1500">${esc(task.note)}</textarea>
          <button name="action" value="task">Save task</button></fieldset></form>`;
      }).join("")}</details>` : "";
    const retries = `<form method="post" class="actions"><input type="hidden" name="reference" value="${reference}">
      ${order.welcome_sent_at ? "" : '<button name="action" value="welcome">Retry welcome email</button>'}
      ${submitted && !order.progress_sent_at ? '<button name="action" value="progress">Retry progress email</button>' : ""}</form>`;
    const messages = submitted ? `<details><summary>Order messages</summary>
      ${reference === expanded ? renderOrderMessages(await orderMessages(null, reference), "Customer") : ""}
      <form method="post" class="reply"><input type="hidden" name="reference" value="${reference}">
      <label for="message-${reference}">Reply to customer</label>
      <textarea id="message-${reference}" name="message" maxlength="2000" required></textarea>
      <button name="action" value="message">Post reply</button></form></details>` : "";
    const date = new Date(String(order.created_at ?? ""));
    const when = Number.isNaN(date.getTime()) ? "—" : displayDate.format(date);
    const missingEmail = !order.welcome_sent_at || (submitted && !order.progress_sent_at);
    const priority = stage === "Blocked" ? 0 : missingEmail || stage === "Details received" ? 1 : stage === "Launched" ? 4 : submitted ? 2 : 3;
    const group = stage === "Launched" && !missingEmail ? "launched" :
      priority <= 1 ? "action" : !submitted ? "waiting" : "active";
    const searchText = [details.school, order.customer_email, order.order_reference, orderPlan(String(order.plan))].join(" ").toLowerCase();
    return { reference, priority, group, searchText, stage, stageClass, missingEmail, when,
      school: esc(details.school || order.customer_email || "School name pending"), email: esc(order.customer_email),
      plan: orderPlan(String(order.plan)), amount: money(Number(order.amount_paid)), submitted,
      summary, controls, messages, retries,
      welcomeSent: Boolean(order.welcome_sent_at), progressSent: Boolean(order.progress_sent_at),
      next: tasks.find(task => task.status === "blocked") ?? tasks.find(task => task.status === "active") ?? tasks.find(task => task.status !== "complete"),
    };
  }));
  const visible = orderRows.filter(row => (filter === "all" || row.group === filter) && row.searchText.includes(query.toLowerCase()))
    .sort((a,b) => a.priority - b.priority);
  const selected = orderRows.find(row => row.reference === expanded);
  const rowHtml = visible.map(row => {
    const href = new URL(queueUrl(filter), request.url);
    href.searchParams.set("order", row.reference);
    href.hash = "order-" + row.reference;
    const active = row === selected;
    return `<tr${active ? ' class="selected"' : ""}>
      <td><a class="order-name" href="${esc(href.pathname + href.search + href.hash)}"${active ? ' aria-current="true"' : ""}>${row.school}</a></td>
      <td>${row.plan}</td><td class="amount">${row.amount}</td>
      <td><span class="badge ${row.stageClass}">${row.stage}</span></td></tr>`;
  }).join("");
  const detail = selected ? `<aside class="order-detail" id="order-${esc(selected.reference)}" aria-labelledby="selected-order-title">
    <h2 id="selected-order-title">${selected.school}</h2>
    <dl class="detail-summary"><dt>Plan</dt><dd>${selected.plan}</dd><dt>Paid</dt><dd>${selected.amount}</dd>
      <dt>Placed</dt><dd>${selected.when}</dd><dt>Contact</dt><dd>${selected.email}</dd></dl>
    <span class="badge ${selected.stageClass}">${selected.stage}</span>
    <section class="detail-next"><h3>${selected.stage === "Blocked" || selected.missingEmail ? adminIcon("attention") : ""}Next action</h3>
      <p>${selected.next ? esc(selected.next.title) : selected.submitted ? "All launch tasks are complete." : "Waiting for the customer’s website details."}</p>
      ${selected.next?.note ? `<p>${esc(selected.next.note)}</p>` : ""}
      ${selected.submitted ? `<a class="queue-link" href="#website-brief">${adminIcon("brief")} View website brief</a>` : ""}</section>
    <section class="detail-section" id="website-brief"><h3>Website brief</h3>
      ${selected.submitted ? selected.summary || "<p>No brief details available.</p>" : "<p>Details will appear here after the customer submits their brief.</p>"}</section>
    <section class="detail-section"><h3>Order activity</h3>${selected.controls}${selected.messages}
      <details${selected.missingEmail ? " open" : ""}><summary>Email delivery</summary>
        <p class="metadata">Welcome · ${selected.welcomeSent ? "Sent" : "Not sent"}<br>Progress · ${selected.progressSent ? "Sent" : "Not sent"}</p>${selected.retries}</details>
      <p class="metadata">Order reference · ${esc(selected.reference)}</p></section>
  </aside>` : "";
  const metrics = [
    { key:"all", label:"All orders", value:orderRows.length },
    { key:"action", label:"Needs attention", value:orderRows.filter(row => row.group === "action").length },
    { key:"waiting", label:"Awaiting customer details", value:orderRows.filter(row => row.group === "waiting").length },
    { key:"launched", label:"Launched", value:orderRows.filter(row => row.group === "launched").length },
  ];
  return render(`<div class="order-workspace"><section class="order-queue" aria-labelledby="paid-orders-title">
    <div class="queue-header"><h1 class="admin-heading" id="paid-orders-title">Paid orders</h1>
      <a class="queue-link" href="${esc(queueUrl(filter))}">Refresh</a></div>
    <nav class="views" aria-label="Order views">
      <a href="${esc(queueUrl("all", false, ""))}"${!viewTest ? ' aria-current="page"' : ""}>Orders (${liveCount})</a>
      <a href="${esc(queueUrl("all", true, ""))}"${viewTest ? ' aria-current="page"' : ""}>Test orders (${testCount})</a>
    </nav>
    <div class="order-toolbar"><form method="get" action="/admin/orders">
      ${viewTest ? '<input type="hidden" name="view" value="test">' : ""}${filter === "all" ? "" : `<input type="hidden" name="filter" value="${filter}">`}
      ${queueSearch("Search orders", query, "Search orders")}<button class="queue-link" type="submit">Search</button>
    </form>${queueFilters(metrics.map(item => ({ label:item.label,value:item.value,href:queueUrl(item.key),selected:item.key === filter,attention:item.key==="action"&&item.value>0 })))}</div>
    ${message ? `<p class="queue-notice" role="status">${message}</p>` : ""}
    ${rowHtml ? `<div class="table-scroll"><table class="orders-table" aria-label="${viewTest ? "Test orders" : "Customer orders"}">
      <thead><tr><th scope="col">Driving school</th><th scope="col">Plan</th><th scope="col" class="amount">Paid</th><th scope="col">Status</th></tr></thead>
      <tbody>${rowHtml}</tbody></table></div><p class="queue-count">${visible.length} of ${orderRows.length} orders</p>` :
      `<div class="queue-panel queue-empty"><h2>${orderRows.length ? "No matching orders" : viewTest ? "No test orders yet" : "No paid orders yet"}</h2>
      <p>${orderRows.length ? `<a href="${esc(queueUrl("all",viewTest,""))}">Clear search and filters</a>` : viewTest ? "Stripe test purchases will appear here." : "Customer purchases appear here as soon as Stripe confirms payment."}</p></div>`}
  </section>${detail}</div>`);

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
    if (action === "task") {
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
    } else if (action === "welcome" || action === "progress") {
      const { data, error } = await client.rpc("yotion_admin_paid_orders");
      const order = data?.find((row: { order_reference: string }) => row.order_reference === reference);
      if (error || !order) throw new Error("Order not found");
      await sendOrderEmail(action, { session: order.stripe_session_id });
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
  destination.hash = "order-" + reference;
  return NextResponse.redirect(destination, 303);
}
