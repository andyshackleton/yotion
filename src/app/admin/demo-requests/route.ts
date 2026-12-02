import { adminIcon } from "../../../lib/yotion-admin-icons";
import { ageLabel, overviewAction, overviewContent, queueOverview, queueOverviewStyles } from "../../../lib/yotion-admin-queue-overview";
import { NextRequest, NextResponse } from "next/server";
import { adminShell } from "../../../lib/yotion-admin-shell";
import { queueFilters, queueSearch, queueStyles } from "../../../lib/yotion-admin-queue";
import { isAdmin } from "../../../lib/yotion-admin-auth";
import { db } from "../../../lib/yotion-db";
import { escapeOrderHtml as esc } from "../../../lib/yotion-order-progress";

export const dynamic = "force-dynamic";

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" });
const blank = "—";
const groups = {
  new: "New requests", working: "Being prepared", ready: "Ready to send", closed: "Sent or closed",
} as const;

function group(status: string): keyof typeof groups {
  if (["sent", "converted", "declined", "activated"].includes(status)) return "closed";
  if (status === "ready") return "ready";
  if (["reviewing", "preparing", "approved"].includes(status)) return "working";
  return "new";
}

const styles = queueStyles + queueOverviewStyles + `
  .order-queue{min-width:0}
  .queue-tools{padding:.7rem 0 1rem;border-bottom:0}
  .queue-tools form{flex:0 1 25rem}
  .orders-table th:first-child{width:31%}
  .orders-table th:nth-child(2){width:22%}
  .orders-table th:nth-child(3){width:25%}
  .orders-table th:nth-child(4){width:10%}
  .orders-table small{display:block;color:var(--yotion-muted)}
  @media(max-width:650px){.orders-table th:last-child{width:17%}.orders-table th:first-child{width:31%}}
`;
export async function GET(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
  const { data, error } = await db().rpc("yotion_admin_list_demo_requests");
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  const requested = request.nextUrl.searchParams.get("filter") ?? "";
  const filter = Object.hasOwn(groups, requested) ? requested : "all";
  const queueUrl = (selection: string, search = query) => {
    const params = new URLSearchParams();
    if (selection !== "all") params.set("filter", selection);
    if (search) params.set("q", search);
    return "/admin/demo-requests" + (params.size ? "?" + params : "");
  };
  const rows = ((data ?? []) as Record<string, unknown>[]).map(record => ({
    record, bucket: group(String(record.status ?? "received").toLowerCase()),
  }));
  const priority = { ready: 0, new: 1, working: 2, closed: 3 };
  const visible = rows.filter(({ record, bucket }) => (filter === "all" || bucket === filter) &&
    [record.school, record.name, record.email].join(" ").toLowerCase().includes(query.toLowerCase()))
    .sort((a,b) => priority[a.bucket] - priority[b.bucket] ||
      new Date(String(b.record.created_at)).getTime() - new Date(String(a.record.created_at)).getTime());
  const counts = [{ key:"all",label:"All requests",value:rows.length }, ...Object.entries(groups).map(([key,label]) =>
    ({ key,label,value:rows.filter(row => row.bucket === key).length }))];
  const selected = visible.findIndex(({ record }) => String(record.id) === request.nextUrl.searchParams.get("overview"));
  const back = esc(queueUrl(filter));
  const entries = visible.map(({ record, bucket }) => {
    const base = "/admin/requests/" + encodeURIComponent(String(record.id));
    const detailUrl = new URL(queueUrl(filter), request.url);
    detailUrl.searchParams.set("overview", String(record.id));
    const received = new Date(String(record.created_at ?? ""));
    const when = Number.isNaN(received.getTime()) ? blank : date.format(received);
    const rawStatus = String(record.status ?? "received").replace(/_/g, " ");
    const title = String(record.school || "School name pending");
    const status = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);
    const tone = bucket === "new" ? "blocked" : bucket === "closed" ? "launched" : "";
    const placedAt = Number.isNaN(received.getTime()) ? undefined : received.getTime();
    return { base, placedAt, href: esc(detailUrl.pathname + detailUrl.search), when, title, status, tone, bucket, record };
  });
  const list = entries.map((item, index) => `<tr${index === selected ? ' class="selected"' : ""}>
    <td><a class="order-name" href="${item.href}" data-overview="${index}">${esc(item.title)}</a>
      ${item.record.name ? `<small>${esc(item.record.name)}</small>` : ""}</td>
    <td><span class="badge ${item.tone}">${esc(item.status)}</span></td><td>${item.when}</td>
    <td><span title="${item.when}">${esc(ageLabel(item.placedAt))}</span></td><td class="row-action">${overviewAction(item.href, item.title, index, index === selected)} <a class="queue-link" href="${esc(item.base+"/workspace")}" title="Open workspace" aria-label="Open workspace for ${esc(item.title)}">${adminIcon("chevron")}</a></td></tr>`).join("");
  const detail = queueOverview(entries.map(({ base, title, status, tone, record, when, bucket, placedAt }) => overviewContent({
    title, status, tone,
    contact: String(record.name || record.email || "Contact not supplied"),
    backupContact: record.name && record.email ? String(record.email) : undefined,
    facts: [["Request", "Free website demo"], ["Received", when],
      ["Teaching area", String(record.postcode || "Not supplied")]],
    placedAt, ageVerb: "Received",
    checklist: [
      { href: base + "/workspace", label: "Review request", status: bucket === "new" ? "Awaiting review" : "Complete", tone: bucket === "new" ? "pending" : "complete" },
      ...((String(record.status) === "declined") ? [] : [
        { href: base + "/website", label: "Prepare website draft", status: bucket === "ready" || bucket === "closed" ? "Complete" : bucket === "working" ? "In progress" : "Upcoming",
          tone: (bucket === "ready" || bucket === "closed" ? "complete" : "pending") as "complete" | "pending" },
        { href: base + "/publishing", label: "Share private demo", status: bucket === "closed" ? "Complete" : bucket === "ready" ? "Ready to send" : "Upcoming",
          tone: (bucket === "closed" ? "complete" : "pending") as "complete" | "pending" },
      ]),
    ],
    shortcuts: [
      { href: base + "/workspace", label: "Request brief", icon: "brief" },
      ...(bucket === "ready" || bucket === "closed" ? [{ href: base + "/publishing", label: "Publishing", icon: "mail" as const }] :
        bucket === "working" ? [{ href: base + "/website", label: "Website draft", icon: "brief" as const }] : []),
    ],
    workspace: base + "/workspace", back,
  })), selected);
  const html = adminShell({ title:"Demo requests", section:"demos", styles, body:`
    <section class="order-queue"><div class="queue-header"><div><h1 class="admin-heading">Demo requests</h1><p>Review free demo requests, prepare the draft and send it when it’s ready.</p></div>
      <a class="queue-link" href="${esc(queueUrl(filter))}">Refresh requests</a></div>
    ${error ? '<p class="queue-notice" role="alert">Requests could not be loaded. Please refresh and try again.</p>' :
      `${queueFilters(counts.map(item => ({ label:item.label,value:item.value,href:queueUrl(item.key),selected:item.key === filter,attention:item.key === "ready" && item.value > 0 })))}
      <div aria-label="Demo request queue">
        <div class="queue-tools"><form method="get" action="/admin/demo-requests">
          ${filter === "all" ? "" : `<input type="hidden" name="filter" value="${filter}">`}
          ${queueSearch("Search requests", query, "Search by school, contact or email")}
          <button class="queue-link" type="submit">Search</button></form><p class="queue-count">${visible.length} of ${rows.length} requests</p></div>
        ${list ? `<div class="table-scroll"><table class="orders-table" aria-label="Demo requests"><thead><tr>
          <th scope="col">Driving school</th><th scope="col">Status</th><th scope="col">Received</th><th scope="col">Age</th><th scope="col" class="row-action">Actions</th>
          </tr></thead><tbody>${list}</tbody></table></div>` :
          `<div class="queue-empty"><h2>${rows.length ? "No matching requests" : "No demo requests yet"}</h2>
          <p>${rows.length ? '<a href="/admin/demo-requests">Clear search and filters</a>' : "New free demo requests will appear here."}</p></div>`}
      </div>`}</section>${detail}` });
  return new NextResponse(html,{status:error ? 503 : 200,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer"}});
}
