import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../../lib/yotion-admin-auth";
import { isSameOriginPost } from "../../../../lib/yotion-admin-csrf";
import { adminShell } from "../../../../lib/yotion-admin-shell";
import { queueStyles } from "../../../../lib/yotion-admin-queue";
import { db } from "../../../../lib/yotion-db";
import { escapeOrderHtml as esc } from "../../../../lib/yotion-order-progress";
import { outreachHtml, outreachWorkspace } from "../../../../lib/yotion-outreach-admin";
import { findProspects, type Prospect } from "../../../../lib/yotion-prospect-finder";

import { emptyOutreachBrief } from "../../../../lib/yotion-outreach";
import { companyRegisterUrl, prospectEmailStatus, readEmailEvidence, type OutreachEmailStatus } from "../../../../lib/yotion-outreach-email";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

type Result = Prospect & { emailStatus: OutreachEmailStatus };

function render(area = "", limit = 5, results?: Result[], error = "", status = 200) {
  return outreachHtml(adminShell({
    title: "Prospect Finder",
    section: "outreach",
    styles: `${queueStyles}
      .prospect-search{max-width:66rem}.prospect-search header{margin:1rem 0}
      .prospect-form{display:flex;flex-wrap:wrap;align-items:end;gap:1rem;padding:1rem}
      .prospect-form label{display:grid;gap:.35rem;font-weight:600}
      .prospect-form input{min-height:44px;border:1px solid var(--yotion-line);border-radius:8px;padding:.55rem .7rem;font:inherit}
      .prospect-form label:first-child{flex:1 1 16rem}
      .prospect-form input[type=number]{width:7ch}
      .prospect-form button{min-height:44px;cursor:pointer}
      .prospect-results{display:grid;gap:.75rem;padding:0;list-style:none}
      .prospect-card{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem 1rem;padding:1rem}
      .prospect-card>div{flex:1 1 18rem}.prospect-card h3,.prospect-card p{margin:0 0 .4rem}
    `,
    body: `<section class="prospect-search">
      <a href="/admin/outreach">Back to Outreach</a>
      <header><h1 class="admin-heading">Prospect Finder</h1><p>Find independent driving schools and instructors by area. Check the source before preparing a demo.</p></header>
      <form method="post" class="queue-panel prospect-form">
        <label>Town, city or postcode area<input name="area" value="${esc(area)}" required maxlength="80" placeholder="Liverpool"></label>
        <label>Maximum results<input name="limit" type="number" min="1" max="15" value="${limit}" required></label>
        <button class="queue-link" type="submit">Find prospects</button>
      </form>
      ${error ? `<p class="queue-notice" role="alert">${esc(error)}</p>` : ""}
      ${results ? `<h2>Results for ${esc(area)}</h2>${results.length ? `<ul class="prospect-results">${results.map(result => `<li class="queue-panel prospect-card">
        <div><h3>${esc(result.school)}</h3><p>${esc(result.summary)}</p>
        <p><strong>${esc(result.emailStatus.label)}</strong> · ${esc(result.emailStatus.detail)}</p>
        ${result.emailEvidence.email ? `<p>${esc(result.emailEvidence.email)}</p>` : ""}
        <a href="${esc(result.source)}" target="_blank" rel="noopener noreferrer">Check source</a>
        ${result.emailEvidence.companyNumber ? ` · <a href="${companyRegisterUrl(result.emailEvidence.companyNumber)}" target="_blank" rel="noopener noreferrer">Companies House</a>` : ""}</div>
        ${result.emailStatus.blocked ? "" : `<form method="post">
          <input type="hidden" name="school" value="${esc(result.school)}">
          ${Object.entries(result.emailEvidence).map(([key, value]) => `<input type="hidden" name="${key}" value="${esc(value)}">`).join("")}
          <button class="queue-link" name="action" value="prepare">Prepare demo</button>
        </form>`}
      </li>`).join("")}</ul>` : "<p>No new prospects with a matching public source were found. Try a nearby area.</p>"}` : ""}
    </section>
    <script>
      const form = document.querySelector(".prospect-form");
      form.addEventListener("submit", () => {
        const button = form.querySelector("button");
        button.disabled = true;
        button.textContent = "Searching…";
      });
      window.addEventListener("pageshow", () => {
        const button = form.querySelector("button");
        button.disabled = false;
        button.textContent = "Find prospects";
      });
    </script>`,
  }), status);
}

export async function GET(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url));
  return render();
}

export async function POST(request: NextRequest) {
  if (!await isAdmin()) return NextResponse.redirect(new URL("/admin/login", request.url), 303);
  if (!isSameOriginPost(request)) return new NextResponse("Forbidden", { status: 403 });

  const form = new URLSearchParams(await request.text());
  if (form.get("action") === "prepare") {
    const school = (form.get("school") ?? "").trim().slice(0, 120);
    if (!school) return render("", 5, undefined, "Choose a prospect first.", 422);
    const emailEvidence = readEmailEvidence(key => form.get(key));
    return outreachHtml(outreachWorkspace({ id: randomUUID(), brief: { ...emptyOutreachBrief, school, emailEvidence } }));
  }
  const area = (form.get("area") ?? "").trim();
  const limit = Number(form.get("limit"));
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .,'’()\-]{0,79}$/u.test(area) ||
      !Number.isInteger(limit) || limit < 1 || limit > 15) {
    return render(area.slice(0, 80), 5, undefined, "Enter a UK area and a result limit from 1 to 15.", 422);
  }
  try {
    const queue = await db().rpc("yotion_admin_outreach_offer_queue");
    if (queue.error) throw new Error("Outreach queue lookup failed");
    const existing = ((queue.data ?? []) as { school_name: string; status: string }[]).filter(row => row.status !== "Do not contact").map(row => row.school_name);
    const found = await findProspects(area, existing, limit);
    const results = await Promise.all(found.map(async result => {
      const emailStatus = await prospectEmailStatus(result.school, result.emailEvidence)
        .catch(() => ({ label: "Check unavailable", detail: "The do-not-contact list could not be checked." }));
      return { ...result, emailStatus };
    }));
    return render(area, limit, results);
  } catch (error) {
    console.error("Yotion Prospect Finder failed", error);
    return render(area, limit, undefined, "The search could not be completed. Try again in a moment.", 503);
  }
}
