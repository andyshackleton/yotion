import { adminIcon } from "./yotion-admin-icons";
import { escapeOrderHtml as esc } from "./yotion-order-progress";

export const queueOverviewStyles = `
  .table-scroll{overflow-x:auto;background:#fff;border:1px solid var(--yotion-line);border-radius:14px;box-shadow:0 2px 8px #172e2b06}
  .orders-table{width:100%;min-width:29rem;border-collapse:collapse;text-align:left;table-layout:auto;font-size:.875rem}
  .orders-table :is(th,td){border-block-end:1px solid var(--yotion-line);padding:.65rem .85rem;vertical-align:middle;overflow-wrap:anywhere}
  .orders-table th{border-block-start:0;font-size:.8125rem;font-weight:600;background:#f7f8fa;color:var(--yotion-muted)}
  .orders-table th:first-child{width:32%}.orders-table th:nth-child(2){width:24%}.orders-table th:nth-child(3){width:14%}.orders-table th:nth-child(4){width:18%}.orders-table th:last-child{width:96px}
  .orders-table .row-action{text-align:right;white-space:nowrap}.orders-table .row-action .queue-link{width:34px;min-height:34px;padding:0}
  .orders-table tbody tr:last-child td{border-bottom:0}.orders-table tbody td{background:transparent}.orders-table .amount{text-align:left;white-space:nowrap;font-variant-numeric:tabular-nums}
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
  .drawer-heading{padding-block:1rem;border-bottom:1px solid var(--yotion-line)}
  .drawer-body{flex:1;padding-block:1rem}
  .drawer-footer{position:sticky;bottom:0;padding-block:1rem;background:white;border-top:1px solid var(--yotion-line)}
  .drawer-footer .workspace-link{display:flex;justify-content:space-between;width:100%;min-height:42px}
  .drawer-status{display:inline-block;border-radius:999px;padding:.2rem .6rem;background:#e9f3e6;color:var(--yotion-green);font-size:.8125rem;font-weight:600;margin-top:.65rem}
  .drawer-status.blocked{background:#f8efcf;color:#61491c}
  .drawer-next{background:#f4f6f5;border:1px solid var(--yotion-line);border-radius:10px;padding:.9rem 1rem;margin-top:0}
  .drawer-next .queue-link{margin-top:.25rem}
  .drawer-section a{display:flex;align-items:center;gap:.6rem;padding:.7rem 0;color:var(--yotion-green);text-decoration:none;border-bottom:1px solid var(--yotion-line)}
  .drawer-section a:hover{text-decoration:underline}
  .drawer-section a svg:last-child{margin-left:auto}
  .drawer-heading{display:flex;align-items:start;justify-content:space-between;gap:1rem}
  .drawer-heading .queue-link{flex:none;gap:.35rem}
  .admin-content .drawer-heading h2{font-size:1.25rem;font-weight:600;overflow-wrap:anywhere}
  .drawer-heading p{margin:.35rem 0 0;color:var(--yotion-muted);overflow-wrap:anywhere}
  .drawer-age{display:flex;align-items:center;gap:.45rem;margin:0 0 .8rem;color:var(--yotion-green);font-weight:700}
  .drawer-checklist{margin:1.25rem 0 0}
  .drawer-checklist ul{list-style:none;padding:0;margin:.35rem 0 0}
  .drawer-checklist a{display:grid;grid-template-columns:1.15rem minmax(0,1fr) auto 1rem;align-items:center;gap:.45rem;padding:.65rem 0;border-bottom:1px solid var(--yotion-line);color:var(--yotion-ink);text-decoration:none}
  .drawer-checklist a:hover{text-decoration:underline}
  .drawer-checklist small{color:var(--yotion-muted);font-size:.78rem}
  .drawer-checklist .complete{color:var(--yotion-green)}
  .drawer-checklist .blocked{color:#80551d}
  .drawer-facts{margin:1rem 0 0}
  .drawer-facts div{display:grid;grid-template-columns:7.4rem minmax(0,1fr);gap:.65rem;padding:.55rem 0;border-bottom:1px solid var(--yotion-line)}
  .drawer-facts dt{color:var(--yotion-muted)}
  .drawer-facts dd{margin:0;overflow-wrap:anywhere}
  .drawer-next .drawer-next-title{font-weight:600}
  .drawer-next a{display:inline-flex;align-items:center;gap:.25rem;margin-top:.25rem;color:var(--yotion-green)}
  .drawer-section{padding-top:1.3rem}
  .admin-content .order-drawer h3{font-size:.9375rem;font-weight:600}
  .drawer-note{color:var(--yotion-muted)}
  .drawer-next p{margin:.35rem 0;overflow-wrap:anywhere}
  .admin-content .workspace-link{gap:.45rem;background:var(--yotion-green);border-color:var(--yotion-green);color:#fff;font-weight:700}
  .admin-content .workspace-link:hover{background:var(--yotion-deep)}
  @media(max-width:650px){.orders-table{min-width:38rem;font-size:.85rem}.orders-table :is(th,td){padding:.6rem .25rem}.orders-table th{font-size:.85rem}.orders-table th:last-child{width:15%}.orders-table th:first-child{width:27%}}
`;

export function ageLabel(timestamp: number | undefined, now = Date.now()) {
  if (timestamp === undefined || !Number.isFinite(timestamp)) return "—";
  const hours = Math.floor(Math.max(0, now - timestamp) / 3_600_000);
  const days = Math.floor(hours / 24);
  return hours === 0 ? "<1h" : [days && days + "d", hours % 24 && hours % 24 + "h"].filter(Boolean).join(" ");
}

export function overviewAction(href: string, title: string, index: number, selected: boolean) {
  return `<a class="queue-link" href="${href}" aria-label="View ${esc(title)}" title="View overview"
    aria-haspopup="dialog" data-overview="${index}"${selected ? " data-current-overview" : ""}>${adminIcon("eye")}</a>`;
}

export function overviewContent(input: {
  title: string; contact: string; backupContact?: string; status: string; tone: string;
  facts: [string, string][]; next?: string; reason?: string; placedAt?: number; ageVerb?: "Received";
  checklist?: { href: string; label: string; status: string; tone: "complete" | "blocked" | "pending" }[];
  shortcuts: { href: string; label: string; icon: "brief" | "message" | "mail" }[];
  workspace: string; back: string;
}) {
  return `<div class="drawer-main">
    <header class="drawer-heading"><div><h2 id="selected-order-title">${esc(input.title)}</h2>
      <p>${esc(input.contact)}${input.backupContact ? `<br>${esc(input.backupContact)}` : ""}</p>
      <span class="drawer-status ${input.tone}">${esc(input.status)}</span></div>
      <a class="queue-link" href="${input.back}" data-close-drawer autofocus aria-label="Close">${adminIcon("close")}</a></header>
    <div class="drawer-body">
      ${input.placedAt !== undefined ? `<p class="drawer-age" data-placed-at="${input.placedAt}" data-age-verb="${input.ageVerb ?? "Placed"}">${adminIcon("clock")} <span></span></p>` : ""}
      ${input.next ? `<section class="drawer-next"><h3>Next action</h3><p class="drawer-next-title">${esc(input.next)}</p>
        ${input.reason ? `<p class="drawer-note">${esc(input.reason)}</p>` : ""}
      </section>` : ""}
      <dl class="drawer-facts">${input.facts.map(([label,value]) =>
        `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>
      ${input.checklist ? `<nav class="drawer-checklist" aria-label="Order checklist"><h3>Order checklist</h3><ul>
        ${input.checklist.map(item => `<li><a href="${item.href}">
          <span class="${item.tone}">${adminIcon(item.tone === "complete" ? "check" : item.tone === "blocked" ? "attention" : "circle")}</span>
          <span>${esc(item.label)}</span><small class="${item.tone}">${esc(item.status)}</small>${adminIcon("chevron")}
        </a></li>`).join("")}</ul></nav>` : ""}
      <nav class="drawer-section" aria-label="Workspace shortcuts"><h3>Shortcuts</h3>
        ${input.shortcuts.map(item => `<a href="${item.href}">${adminIcon(item.icon)} ${esc(item.label)} ${adminIcon("chevron")}</a>`).join("")}
      </nav>
    </div>
    <footer class="drawer-footer"><a class="queue-link workspace-link" href="${input.workspace}">Open workspace ${adminIcon("chevron")}</a></footer>
  </div>`;
}

export function queueOverview(entries: string[], selected: number) {
  return `<dialog class="order-drawer" id="order-drawer" aria-labelledby="selected-order-title"${selected !== -1 ? " open" : ""}>${selected !== -1 ? entries[selected] : ""}</dialog>
    ${entries.map((content,index) => `<template id="overview-${index}">${content}</template>`).join("")}
    <script>
      const drawer = document.getElementById("order-drawer");
      let trigger = document.querySelector("[data-current-overview]");
      function showOverview() {
        const age = drawer.querySelector("[data-placed-at]");
        if (age) {
          const hours = Math.floor(Math.max(0, Date.now() - Number(age.dataset.placedAt)) / 3600000);
          const days = Math.floor(hours / 24);
          const remainder = hours % 24;
          const dayLabel = days ? days + (days === 1 ? " day" : " days") : "";
          const hourLabel = remainder ? remainder + (remainder === 1 ? " hour" : " hours") : "";
          age.querySelector("span").textContent = hours ? (age.dataset.ageVerb || "Placed") + " " + [dayLabel, hourLabel].filter(Boolean).join(" ") + " ago" : (age.dataset.ageVerb || "Placed") + " less than an hour ago";
        }
        drawer.showModal();
      }
      if (drawer.open && drawer.showModal) {
        drawer.removeAttribute("open");
        showOverview();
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
        showOverview();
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
}
