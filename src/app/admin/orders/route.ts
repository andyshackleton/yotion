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

function render(body: string, status = 200) {
  return new Response(adminShell({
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
  .orders-table .row-action{text-align:right;white-space:nowrap}.orders-table .row-action .queue-link{gap:.35rem;min-height:34px;font-weight:700}
  .orders-table .amount{text-align:left;white-space:nowrap;font-variant-numeric:tabular-nums}
  .orders-table tr.selected{background:#e9f2e5}.orders-table tr.selected td:first-child{box-shadow:inset 3px 0 var(--yotion-green)}
  .orders-table tbody tr:hover{background:#f4f8f0}.orders-table tbody tr.selected:hover{background:#e9f2e5}
  .order-name{color:var(--yotion-ink);text-decoration:none}.order-name:hover{text-decoration:underline}
  .admin-content .orders-table .badge{display:inline-block;width:fit-content;padding:.17rem .47rem;border-radius:999px;font-size:.875rem;font-weight:400;background:#edf0ee;color:#274a3b}
  .orders-table .badge.wait{background:#e9ecea}.orders-table .badge.blocked{background:#edf0b3;color:#46491c}.orders-table .badge.launched{background:#e0efda}
  html:has(.order-drawer:modal){overflow:hidden}
  .order-drawer{position:fixed;inset:0 0 0 auto;margin:0;width:min(100%,29rem);max-width:none;height:100dvh;max-height:none;
    border:0;border-left:1px solid var(--yotion-line);padding:0;background:#f2f7ef;color:var(--yotion-ink);overflow:auto;overscroll-behavior:contain;box-shadow:-12px 0 40px #172e2b24}
  .order-drawer::backdrop{background:#172e2b55}
  .drawer-main{padding:clamp(1rem,5vw,1.6rem)}
  .drawer-heading{display:flex;align-items:start;justify-content:space-between;gap:1rem}
  .drawer-heading .queue-link{flex:none;gap:.35rem}
  .admin-content .drawer-heading h2{font-size:1.75rem;font-weight:700;overflow-wrap:anywhere}
  .drawer-heading p{margin:0 0 .3rem;color:var(--yotion-muted)}
  .order-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin:1.5rem 0}
  .order-facts > :last-child{grid-column:1/-1}
  .order-facts dt{font-size:.875rem;color:var(--yotion-muted)}
  .order-facts dd{margin:0;font-weight:700;overflow-wrap:anywhere}
  .drawer-section{border-top:1px solid var(--yotion-line);padding:1rem 0}
  .admin-content .drawer-section h3,.admin-content .work-section h2{font-weight:700}
  .drawer-section p{margin:.4rem 0;overflow-wrap:anywhere}
  .drawer-shortcuts{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.75rem}
  .drawer-shortcuts a{gap:.4rem}
  .admin-content .workspace-link{gap:.45rem;background:var(--yotion-green);border-color:var(--yotion-green);color:#fff;font-weight:700}
  .admin-content .workspace-link:hover{background:var(--yotion-deep)}
  .order-workspace{padding:clamp(1rem,3vw,2rem);max-width:78rem;margin:auto}
  .order-workspace header{margin:1rem 0 1.5rem}
  .order-workspace header p{margin:.5rem 0;color:var(--yotion-muted);overflow-wrap:anywhere}
  .order-workspace .admin-heading{font-weight:700}
  .work-nav{display:flex;gap:.6rem;flex-wrap:wrap;margin-bottom:1rem}
  .work-nav .queue-link{gap:.45rem}
  .work-section{scroll-margin-top:calc(var(--admin-header-height) + 1rem);padding:1.25rem;border:1px solid var(--yotion-line);border-radius:10px;margin-bottom:1rem}
  .work-section details{margin:.65rem 0}
  .work-section summary{cursor:pointer;font-weight:700}
  .work-section dd{margin:0 0 .55rem;overflow-wrap:anywhere;white-space:pre-wrap}
  .task-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:1rem}
  .metadata{color:var(--yotion-muted);font-size:.875rem;overflow-wrap:anywhere}
  .actions{display:flex;gap:.5rem;flex-wrap:wrap}.actions:empty{display:none}
  button{padding:.45rem .75rem;border:1px solid var(--yotion-green);border-radius:6px;color:white;background:var(--yotion-green);font:400 15px var(--yotion-font)}
  button:hover{filter:brightness(.93)}
  .task-edit,.reply{display:grid;gap:.4rem;margin:.65rem 0}.task-edit{border:1px solid var(--yotion-line);border-radius:6px}
  .task-edit{scroll-margin-top:calc(var(--admin-header-height) + 1rem)}
  .task-edit legend{font-weight:700}.task-edit button,.reply button{justify-self:start;margin-top:.25rem}
  select,input,textarea{min-width:0;width:100%;border:1px solid #8ba295;border-radius:5px;padding:.45rem;color:var(--yotion-ink);background:#fff}
  textarea{min-height:5rem;resize:vertical}.reply label,.task-edit label{font-size:.9rem}
  .order-messages{list-style:none;padding:0}.order-messages li{border-bottom:1px solid var(--yotion-line);padding:.55rem 0}.order-messages time{display:block;font-size:.85rem;color:var(--yotion-muted)}.order-messages p{white-space:pre-wrap;overflow-wrap:anywhere}
  @media(max-width:650px){.orders-table{min-width:0;font-size:.9rem}.orders-table :is(th,td){padding:.6rem .25rem}.orders-table th{font-size:.85rem}.orders-table .row-action svg{display:none}.orders-table .row-action .queue-link{padding-inline:.35rem}.orders-table th:last-child{width:15%}.orders-table th:first-child{width:27%}}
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
    const controls = itinerary ? `<div class="task-list">
      ${tasks.map(task => {
        const id = `${esc(reference)}-${task.task}`;
        return `<form method="post"><input type="hidden" name="reference" value="${esc(reference)}"><input type="hidden" name="task" value="${task.task}">
          <fieldset class="task-edit" id="task-${task.task}"><legend>${task.title}</legend>
          <label for="status-${id}">Status</label><select id="status-${id}" name="status">
          ${Object.entries(taskStatus).map(([key,label]) => `<option value="${key}"${task.status === key ? " selected" : ""}>${label}</option>`).join("")}</select>
          <label for="owner-${id}">Owner</label><select id="owner-${id}" name="owner">
          ${Object.entries(taskOwner).map(([key,label]) => `<option value="${key}"${task.owner === key ? " selected" : ""}>${key === "customer" ? "Customer" : label}</option>`).join("")}</select>
          <label for="date-${id}">Planned date and time (UK)</label><input id="date-${id}" name="due" type="datetime-local" value="${esc(task.due_at?.slice(0,16))}">
          <label for="note-${id}">Customer-facing update or blocker reason</label><textarea id="note-${id}" name="note" maxlength="1500">${esc(task.note)}</textarea>
          <button name="action" value="task">Save task</button></fieldset></form>`;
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
      school: esc(details.school || order.customer_email || "School name pending"), email: esc(order.customer_email),
      plan: orderPlan(String(order.plan)), amount: money(Number(order.amount_paid)), submitted,
      summary, controls, reply, retries,
      welcomeSent: Boolean(order.welcome_sent_at), progressSent: Boolean(order.progress_sent_at),
      next: tasks.find(task => task.status === "blocked") ?? tasks.find(task => task.status === "active") ?? tasks.find(task => task.status !== "complete"),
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
    return render(`<article class="order-workspace"><a class="queue-link" href="${back}">← Paid orders</a>
      <header><h1 class="admin-heading">${selected.school}</h1>
        <p>${selected.plan} · ${selected.amount} paid · ${summaryStatus(selected)}</p>
        <p>${selected.email} · ${selected.when}</p><p class="metadata">Order reference · ${esc(selected.reference)}</p></header>
      <nav class="work-nav" aria-label="Order workspace sections">
        <a class="queue-link" href="#brief">${adminIcon("brief")} Website brief</a><a class="queue-link" href="#tasks">${adminIcon("attention")} Launch tasks</a>
        <a class="queue-link" href="#messages">${adminIcon("message")} Messages</a><a class="queue-link" href="#email">${adminIcon("mail")} Email delivery</a></nav>
      ${message ? `<p class="queue-notice" role="status">${message}</p>` : ""}
      <section class="work-section" id="brief"><h2>Website brief</h2>
        ${selected.summary || "<p>Website details will appear here once supplied by the customer.</p>"}</section>
      <section class="work-section" id="tasks"><h2>Launch tasks</h2>
        ${selected.controls || "<p>Launch tasks are available once the website details have been received.</p>"}</section>
      <section class="work-section" id="messages"><h2>Messages</h2>
        ${selected.reply ? messages + selected.reply : "<p>Order messaging is available once the customer has submitted their website details.</p>"}</section>
      <section class="work-section" id="email"><h2>Email delivery</h2>
        <p>Welcome · ${selected.welcomeSent ? "Sent" : "Not sent"}</p>
        <p>Progress · ${selected.progressSent ? "Sent" : selected.submitted ? "Not sent" : "Waiting for website details"}</p>
        ${selected.retries}</section></article>`);
  }
  const rowHtml = visible.map(row => {
    const href = orderUrl(row.reference, "overview");
    return `<tr${row === selected ? ' class="selected"' : ""}>
      <td><a class="order-name" href="${href}">${row.school}</a></td>
      <td>${row.plan}</td><td class="amount">${row.amount}</td>
      <td><span class="badge ${row.stageClass}">${summaryStatus(row)}</span></td>
      <td class="row-action"><a class="queue-link" href="${href}" aria-label="View ${row.school}" aria-haspopup="dialog"
        ${row === selected ? 'data-drawer-trigger' : ""}>View ${adminIcon("chevron")}</a></td></tr>`;
  }).join("");
  const detail = selected ? `<dialog class="order-drawer" id="order-drawer" aria-labelledby="selected-order-title" open>
    <div class="drawer-main">
      <header class="drawer-heading"><div><p>Order overview</p><h2 id="selected-order-title">${selected.school}</h2></div>
        <a class="queue-link" href="${back}" data-close-drawer autofocus>${adminIcon("close")} Close</a></header>
      <dl class="order-facts"><div><dt>Plan</dt><dd>${selected.plan}</dd></div><div><dt>Paid</dt><dd>${selected.amount}</dd></div>
        <div><dt>Status</dt><dd>${summaryStatus(selected)}</dd></div><div><dt>Order placed</dt><dd>${selected.when}</dd></div>
        <div><dt>Customer email</dt><dd>${selected.email}</dd></div></dl>
      <section class="drawer-section"><h3>Next action</h3>
        <p>${selected.next ? esc(selected.next.title) : selected.submitted ? "All launch tasks are complete." : "Waiting for the customer’s website details."}</p>
        ${selected.next?.note ? `<p class="metadata">${esc(selected.next.note)}</p>` : ""}
        ${selected.next ? `<a class="queue-link" href="${orderUrl(selected.reference, "order")}#task-${selected.next.task}">Open task</a>` : ""}
        ${selected.missingEmail ? '<p class="metadata">Email delivery needs attention.</p>' : ""}</section>
      <section class="drawer-section"><h3>Quick actions</h3><div class="drawer-shortcuts">
        <a class="queue-link" href="${orderUrl(selected.reference, "order")}#brief">${adminIcon("brief")} Website brief</a>
        ${selected.submitted ? `<a class="queue-link" href="${orderUrl(selected.reference, "order")}#tasks">Review tasks</a>
          <a class="queue-link" href="${orderUrl(selected.reference, "order")}#messages">${adminIcon("message")} Reply to customer</a>` : ""}
        ${selected.missingEmail ? `<a class="queue-link" href="${orderUrl(selected.reference, "order")}#email">${adminIcon("mail")} Review email delivery</a>` : ""}
      </div></section>
      <a class="queue-link workspace-link" href="${orderUrl(selected.reference, "order")}">Open order workspace ${adminIcon("chevron")}</a>
    </div></dialog>
    <script>
      const drawer = document.getElementById("order-drawer");
      const closeDrawer = drawer.querySelector("[data-close-drawer]");
      drawer.removeAttribute("open");
      drawer.showModal();
      closeDrawer.addEventListener("click", (event) => {
        event.preventDefault();
        drawer.close();
      });
      drawer.addEventListener("click", (event) => {
        const bounds = drawer.getBoundingClientRect();
        if (event.target === drawer && (event.clientX < bounds.left || event.clientX > bounds.right)) drawer.close();
      });
      drawer.addEventListener("close", () => {
        history.replaceState(null, "", closeDrawer.href);
        document.querySelector("[data-drawer-trigger]")?.focus({preventScroll: true});
      });
    </script>` : "";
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
