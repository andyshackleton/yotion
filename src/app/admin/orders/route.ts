import { customerWorkspaceShell } from "../../../lib/yotion-admin-workspace";
import { adminIcon } from "../../../lib/yotion-admin-icons";
import { queueSearch, queueStyles } from "../../../lib/yotion-admin-queue";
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
  .table-scroll{overflow-x:auto}
  .orders-table{width:100%;min-width:29rem;border-collapse:collapse;text-align:left;table-layout:fixed;font-size:1.0625rem}
  .orders-table :is(th,td){border-block-end:1px solid var(--yotion-line);padding:.95rem .7rem;vertical-align:middle;overflow-wrap:anywhere}
  .orders-table th{border-block-start:1px solid var(--yotion-line);font-size:1.0625rem;font-weight:700}
  .orders-table th:first-child{width:32%}.orders-table th:nth-child(2){width:24%}.orders-table th:nth-child(3){width:14%}.orders-table th:nth-child(4){width:18%}.orders-table th:last-child{width:12%}
  .orders-table .row-action{text-align:right;white-space:nowrap}.orders-table .row-action .queue-link{width:38px;min-height:38px;padding:0}
  .orders-table .amount{text-align:left;white-space:nowrap;font-variant-numeric:tabular-nums}
  .orders-table tr.selected{background:#e9f2e5}.orders-table tr.selected td:first-child{box-shadow:inset 3px 0 var(--yotion-green)}
  .orders-table tbody tr:hover{background:#f4f8f0}.orders-table tbody tr.selected:hover{background:#e9f2e5}
  .order-name{color:var(--yotion-ink);text-decoration:none}.order-name:hover{text-decoration:underline}
  .admin-content .orders-table .badge{display:inline-block;width:fit-content;padding:.17rem .47rem;border-radius:999px;font-size:.875rem;font-weight:400;background:#edf0ee;color:#274a3b}
  .orders-table .badge.wait{background:#e9ecea}.orders-table .badge.blocked{background:#edf0b3;color:#46491c}.orders-table .badge.launched{background:#e0efda}
  html:has(.order-drawer:modal){overflow:hidden}
  .order-drawer{position:fixed;inset:0 0 0 auto;margin:0;width:min(100%,29rem);max-width:none;height:100dvh;max-height:none;
    border:0;border-left:1px solid var(--yotion-line);padding:0;background:#fff;color:var(--yotion-ink);overflow:auto;overscroll-behavior:contain;box-shadow:-12px 0 40px #172e2b24}
  .order-drawer::backdrop{background:#172e2b55}
  .order-drawer{font:400 .9375rem/1.5 var(--yotion-font)}
  .drawer-main{min-height:100%;display:flex;flex-direction:column}
  .drawer-heading,.drawer-body,.drawer-footer{padding-inline:clamp(1rem,5vw,1.6rem)}
  .drawer-heading{padding-block:1.4rem;border-bottom:1px solid var(--yotion-line)}
  .drawer-body{flex:1;padding-block:1.3rem}
  .drawer-footer{position:sticky;bottom:0;padding-block:1rem;background:white;border-top:1px solid var(--yotion-line)}
  .drawer-footer .workspace-link{display:flex;justify-content:space-between;width:100%;min-height:42px}
  .drawer-status{display:inline-block;border-radius:999px;padding:.2rem .6rem;background:#e9f3e6;color:var(--yotion-green);font-size:.8125rem;font-weight:600;margin-top:.65rem}
  .drawer-status.blocked{background:#f8efcf;color:#61491c}
  .drawer-next{background:#f0f6ed;border:1px solid #dbe8d8;border-radius:10px;padding:.9rem 1rem;margin-top:1rem}
  .drawer-next .queue-link{margin-top:.25rem}
  .drawer-section a{display:flex;align-items:center;gap:.6rem;padding:.7rem 0;color:var(--yotion-green);text-decoration:none;border-bottom:1px solid var(--yotion-line)}
  .drawer-section a:hover{text-decoration:underline}
  .drawer-section a svg:last-child{margin-left:auto}
  .drawer-heading{display:flex;align-items:start;justify-content:space-between;gap:1rem}
  .drawer-heading .queue-link{flex:none;gap:.35rem}
  .admin-content .drawer-heading h2{font-size:1.75rem;font-weight:700;overflow-wrap:anywhere}
  .drawer-heading p{margin:.35rem 0 0;color:var(--yotion-muted);overflow-wrap:anywhere}
  .drawer-payment{margin:0 0 1.2rem;padding-bottom:1rem;border-bottom:1px solid var(--yotion-line);color:var(--yotion-muted)}
  .drawer-payment strong{font-weight:600;color:var(--yotion-ink)}
  .drawer-section{padding-top:1.3rem}
  .admin-content .order-drawer h3{font-size:.9375rem;font-weight:600}
  .drawer-note{color:var(--yotion-muted)}
  .drawer-next p{margin:.35rem 0;overflow-wrap:anywhere}
  .admin-content .workspace-link{gap:.45rem;background:var(--yotion-green);border-color:var(--yotion-green);color:#fff;font-weight:700}
  .admin-content .workspace-link:hover{background:var(--yotion-deep)}
  @media(max-width:650px){.orders-table{min-width:0;font-size:.9rem}.orders-table :is(th,td){padding:.6rem .25rem}.orders-table th{font-size:.85rem}.orders-table th:last-child{width:15%}.orders-table th:first-child{width:27%}}
  `,
  }), status);
}


const orderWorkspaceStyles = `
  .order-next{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;border:1px solid #bfd5c5;border-radius:10px;padding:1.15rem 1.35rem;margin-bottom:1.25rem}
  .order-next :is(h2,p){margin:.2rem 0}.order-next .button{display:flex;align-items:center;gap:.4rem}
  .order-sections{display:grid;gap:1rem;align-content:start;min-width:0}
  .order-sections .meta{grid-template-columns:minmax(6rem,auto) minmax(0,1fr)}
  .order-next,.work-section{scroll-margin-top:calc(var(--admin-header-height) + 1rem)}
  .work-section summary{cursor:pointer;font-weight:700;padding:.55rem 0;border-bottom:1px solid var(--line)}
  .work-section dd{margin:0 0 .55rem;overflow-wrap:anywhere;white-space:pre-wrap}
  .task-list{display:grid;gap:.5rem}
  .task-edit{padding:1rem;background:#f8faf7;min-width:0}
  .task-edit legend{padding-inline:.35rem}
  .task-list summary{display:list-item}
  .task-list summary span{float:right;color:var(--muted);font-size:.85rem;font-weight:400}
  .task-edit button,.reply button,.actions button{cursor:pointer}
  .actions{display:flex;gap:.5rem;flex-wrap:wrap}.actions:empty{display:none}
  button{padding:.45rem .75rem;border:1px solid var(--yotion-green);border-radius:6px;color:white;background:var(--yotion-green);font:400 15px var(--yotion-font)}
  button:hover{filter:brightness(.93)}
  .task-edit,.reply{display:grid;gap:.4rem;margin:.65rem 0}.task-edit{border:1px solid var(--yotion-line);border-radius:6px}
  .task-edit{scroll-margin-top:calc(var(--admin-header-height) + 1rem)}
  .task-edit legend{font-weight:700}.task-edit button,.reply button{justify-self:start;margin-top:.25rem}
  select,input,textarea{min-width:0;width:100%;border:1px solid #8ba295;border-radius:5px;padding:.45rem;color:var(--yotion-ink);background:#fff}
  textarea{min-height:5rem;resize:vertical}.reply label,.task-edit label{font-size:.9rem}
  .order-messages{list-style:none;padding:0}.order-messages li{border-bottom:1px solid var(--yotion-line);padding:.55rem 0}.order-messages time{display:block;font-size:.85rem;color:var(--yotion-muted)}.order-messages p{white-space:pre-wrap;overflow-wrap:anywhere}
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
  const expanded = request.nextUrl.searchParams.get("order");
  const overview = request.nextUrl.searchParams.get("overview");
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
    const stageClass = stage === "Launched" ? "launched" : !submitted ? "wait" : "";
    const next = tasks.find(task => task.status === "blocked") ?? tasks.find(task => task.status === "active") ?? tasks.find(task => task.status !== "complete");
    const controls = itinerary ? `<div class="task-list">
      ${tasks.map(task => {
        const id = `${esc(reference)}-${task.task}`;
        return `<details${task === next ? " open" : ""}><summary>${esc(task.title)} <span>${esc(taskStatus[task.status])}</span></summary>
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
      ${submitted && !order.progress_sent_at ? '<button name="action" value="progress">Retry progress email</button>' : ""}</form>`;
    const reply = submitted ? `<form method="post" class="reply"><input type="hidden" name="reference" value="${esc(reference)}">
      <label for="message-${esc(reference)}">Reply to customer</label>
      <textarea id="message-${esc(reference)}" name="message" maxlength="2000" required></textarea>
      <button name="action" value="message">Post reply</button></form>` : "";
    const date = new Date(String(order.created_at ?? ""));
    const when = Number.isNaN(date.getTime()) ? "—" : displayDate.format(date);
    const missingEmail = !order.welcome_sent_at || (submitted && !order.progress_sent_at);
    const priority = stage === "Blocked" ? 0 : missingEmail || stage === "Details received" ? 1 : stage === "Launched" ? 4 : submitted ? 2 : 3;
    const group = stage === "Launched" && !missingEmail ? "launched" :
      priority <= 1 ? "action" : !submitted ? "waiting" : "active";
    const searchText = [details.school, order.customer_email, order.order_reference, orderPlan(String(order.plan))].join(" ").toLowerCase();
    return { reference, priority, group, searchText, stage, stageClass: group === "action" ? "blocked" : stageClass, missingEmail, when,
      schoolName: String(details.school || order.customer_email || "School name pending"),
      school: esc(details.school || order.customer_email || "School name pending"), email: esc(order.customer_email),
      plan: orderPlan(String(order.plan)), amount: money(Number(order.amount_paid)), submitted,
      summary, controls, reply, retries,
      welcomeSent: Boolean(order.welcome_sent_at), progressSent: Boolean(order.progress_sent_at),
      next,
    };
  }));
  const visible = orderRows.filter(row => (filter === "all" || row.group === filter) && row.searchText.includes(query.toLowerCase()))
    .sort((a,b) => a.priority - b.priority);
  const selected = (expanded ? orderRows : visible).find(row => row.reference === (expanded ?? overview));
  const back = esc(queueUrl(filter));
  const orderUrl = (reference: string, destination: "overview" | "order") => {
    const href = new URL(queueUrl(filter), request.url);
    href.searchParams.set(destination, reference);
    return esc(href.pathname + href.search);
  };
  const summaryStatus = (row: typeof orderRows[number]) => row.stageClass === "blocked" ? "Needs attention" : row.stage;
  if (expanded) {
    if (!selected) return render(`<section class="order-workspace"><h1>Order unavailable</h1><a href="${back}">Back to paid orders</a></section>`, 404);
    const messages = selected.submitted ? renderOrderMessages(await orderMessages(null, selected.reference), "Customer") : "";
    const next = selected.next;
    const body = `<section class="next-work order-next" id="overview"><div><p>Next action</p>
      <h2>${next ? esc(next.title) : selected.submitted ? "Launch tasks complete" : "Awaiting website details"}</h2>
      ${next?.note ? `<p>${esc(next.note)}</p>` : ""}</div>
      ${next ? `<a class="button" href="#task-${next.task}">Open task ${adminIcon("chevron")}</a>` : ""}</section>
      ${message ? `<p class="queue-notice" role="status">${message}</p>` : ""}
      <div class="grid"><div class="order-sections">
        <section class="panel work-section" id="brief"><h2>Website brief</h2>
          ${selected.summary || "<p class=muted>Website details will appear here once supplied by the customer.</p>"}</section>
        <section class="panel work-section" id="tasks"><h2>Launch tasks</h2>
          ${selected.controls || "<p class=muted>Launch tasks are available after the customer submits their website details.</p>"}</section>
        <section class="panel work-section" id="messages"><h2>Messages</h2>
          ${selected.reply ? messages + selected.reply : "<p class=muted>Messaging opens after the customer submits their website details.</p>"}</section>
      </div><aside class="order-sections">
        <section class="panel"><h2>Order at a glance</h2><dl class="meta">
          <dt>Plan</dt><dd>${selected.plan}</dd><dt>Paid</dt><dd>${selected.amount}</dd>
          <dt>Order placed</dt><dd>${selected.when}</dd><dt>Customer email</dt><dd>${selected.email}</dd>
          <dt>Reference</dt><dd>${esc(selected.reference)}</dd></dl></section>
        <section class="panel work-section" id="email"><h2>Email delivery</h2>
          <dl class="meta"><dt>Welcome</dt><dd>${selected.welcomeSent ? "Sent" : "Not sent"}</dd>
          <dt>Progress</dt><dd>${selected.progressSent ? "Sent" : selected.submitted ? "Not sent" : "Waiting for website details"}</dd></dl>
          ${selected.retries}</section></aside></div>`;
    return htmlResponse(customerWorkspaceShell({
      id: selected.reference,
      school: selected.schoolName,
      active: "overview",
      status: summaryStatus(selected),
      navigation: { section: "orders", back: queueUrl(filter), items: [
        ["overview","Overview","#overview"], ["brief","Website brief","#brief"], ["tasks","Launch tasks","#tasks"],
        ["messages","Messages","#messages"], ["email","Email delivery","#email"],
      ] },
      body,
      styles: orderWorkspaceStyles,
    }));
  }
  const rowHtml = visible.map((row, index) => {
    const href = orderUrl(row.reference, "overview");
    return `<tr${row === selected ? ' class="selected"' : ""}>
      <td><a class="order-name" href="${href}" data-overview="${index}">${row.school}</a></td>
      <td>${row.plan}</td><td class="amount">${row.amount}</td>
      <td><span class="badge ${row.stageClass}">${summaryStatus(row)}</span></td>
      <td class="row-action"><a class="queue-link" href="${href}" aria-label="View ${row.school}" title="View order"
        aria-haspopup="dialog" data-overview="${index}"${row === selected ? ' data-current-overview' : ""}>${adminIcon("eye")}</a></td></tr>`;
  }).join("");
  const drawerContent = (row: typeof orderRows[number]) => {
    const workspace = orderUrl(row.reference, "order");
    return `<div class="drawer-main">
      <header class="drawer-heading"><div><h2 id="selected-order-title">${row.school}</h2>
        <p>${row.email}</p><span class="drawer-status ${row.stageClass}">${summaryStatus(row)}</span></div>
        <a class="queue-link" href="${back}" data-close-drawer autofocus aria-label="Close">${adminIcon("close")}</a></header>
      <div class="drawer-body">
        <p class="drawer-payment"><strong>${row.amount} paid</strong> · ${row.plan}<br>${row.when}</p>
        <section class="drawer-next"><h3>Next action</h3>
          <p>${row.next ? esc(row.next.title) : row.submitted ? "All launch tasks are complete." : "Waiting for the customer’s website details."}</p>
          ${row.next?.note ? `<p class="drawer-note">${esc(row.next.note)}</p>` : ""}
          ${row.next ? `<a class="queue-link" href="${workspace}#task-${row.next.task}">Open task</a>` : ""}</section>
        <nav class="drawer-section" aria-label="Workspace shortcuts"><h3>Shortcuts</h3>
          <a href="${workspace}#brief">${adminIcon("brief")} Website brief ${adminIcon("chevron")}</a>
          ${row.submitted ? `<a href="${workspace}#messages">${adminIcon("message")} Messages ${adminIcon("chevron")}</a>` : ""}
          ${row.missingEmail ? `<a href="${workspace}#email">${adminIcon("mail")} Review email delivery ${adminIcon("chevron")}</a>` : ""}
        </nav>
      </div>
      <footer class="drawer-footer"><a class="queue-link workspace-link" href="${workspace}">Open workspace ${adminIcon("chevron")}</a></footer>
    </div>`;
  };
  const detail = `<dialog class="order-drawer" id="order-drawer" aria-labelledby="selected-order-title"${selected ? " open" : ""}>${selected ? drawerContent(selected) : ""}</dialog>
    ${visible.map((row,index) => `<template id="overview-${index}">${drawerContent(row)}</template>`).join("")}
    <script>
      const drawer = document.getElementById("order-drawer");
      let trigger = document.querySelector("[data-current-overview]");
      if (drawer.open && drawer.showModal) {
        drawer.removeAttribute("open");
        drawer.showModal();
      }
      document.querySelector(".order-queue").addEventListener("click", (event) => {
        const link = event.target.closest("[data-overview]");
        if (!link || !drawer.showModal || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const template = document.getElementById("overview-" + link.dataset.overview);
        if (!template) return;
        event.preventDefault();
        trigger = link;
        link.closest("tr").classList.add("selected");
        drawer.replaceChildren(template.content.cloneNode(true));
        drawer.showModal();
        history.replaceState(null, "", link.href);
      });
      drawer.addEventListener("click", (event) => {
        const bounds = drawer.getBoundingClientRect();
        const close = event.target.closest("[data-close-drawer]");
        if (close && drawer.matches(":modal")) event.preventDefault();
        else if (event.target !== drawer || event.clientX >= bounds.left && event.clientX <= bounds.right) return;
        drawer.close();
      });
      drawer.addEventListener("close", () => {
        history.replaceState(null, "", drawer.querySelector("[data-close-drawer]").href);
        trigger?.closest("tr")?.classList.remove("selected");
        trigger?.focus({preventScroll: true});
      });
    </script>`;
  const filters = [
    { key: "all", label: "All" },
    { key: "action", label: "Needs attention" },
    { key: "waiting", label: "Awaiting details" },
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
    ${rowHtml ? `<div class="table-scroll"><table class="orders-table" aria-label="${viewTest ? "Test orders" : "Customer orders"}">
      <thead><tr><th scope="col">Driving school</th><th scope="col">Plan</th><th scope="col" class="amount">Paid</th><th scope="col">Status</th><th scope="col" class="row-action">Actions</th></tr></thead>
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
  destination.hash = action === "task" ? "tasks" : action === "message" ? "messages" : "email";
  return NextResponse.redirect(destination, 303);
}
