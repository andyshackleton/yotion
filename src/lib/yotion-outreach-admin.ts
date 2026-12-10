import { companyRegisterUrl, type EmailEvidence, type OutreachEmailStatus } from "./yotion-outreach-email";
import { NextResponse } from "next/server";
import { customerWorkspaceShell } from "./yotion-admin-workspace";
import { escapeOrderHtml as esc } from "./yotion-order-progress";
import { BRAND_COLOURS } from "./yotion-website-config";
import { outreachStatus, transmissions, type OutreachActivity, type OutreachBrief } from "./yotion-outreach";
import { schoolBrandColours } from "./yotion-school-favicon";

export function outreachHtml(html: string, status = 200) {
  return new NextResponse(html, { status, headers: {
    "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY",
  } });
}

const workspaceStyles = `
  .outreach-form{max-width:42rem}.outreach-form > .panel{margin-bottom:1rem}
  .outreach-form fieldset{min-width:0;margin:0 0 1rem}.outreach-form legend{font-size:1rem;font-weight:700;padding:0 .4rem}
  .outreach-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
  .outreach-field{display:grid;gap:.35rem;align-content:start;font-weight:600}
  .outreach-field small{color:var(--muted);font-weight:400}.outreach-field .outreach-error{color:#9e2525}
  .outreach-field :is(input,select){min-width:0;width:100%;min-height:44px;padding:8px 10px;font:inherit;border:1px solid var(--line);border-radius:8px;background:white;color:var(--ink)}
  .outreach-field input[type=checkbox]{width:auto;min-height:0;margin-right:.35rem}
  .outreach-field [aria-invalid=true]{border-color:#a72c2c}.outreach-error{color:#9e2525}
  .outreach-swatches{display:flex;flex-wrap:wrap;gap:.5rem}
  .outreach-swatches label,.outreach-options label{display:inline-flex;align-items:center;gap:.4rem;border:1px solid var(--line);border-radius:8px;padding:.55rem .7rem;cursor:pointer}
  .outreach-swatches label:has(:checked),.outreach-options label:has(:checked){background:#e7f0eb;border-color:var(--brand)}
  .outreach-swatch{width:1rem;height:1rem;border-radius:50%;border:1px solid #0003}
  .outreach-options{display:flex;flex-wrap:wrap;gap:.5rem;margin-bottom:1rem}
  .outreach-actions{display:flex;align-items:center;flex-wrap:wrap;gap:.9rem}
  .outreach-actions button{border:0;cursor:pointer;font-size:inherit;min-height:44px}
  .outreach-link{overflow-wrap:anywhere}.outreach-price:not([hidden]){display:grid;margin-top:1rem}
  .outreach-visits{margin-top:1rem}
  .outreach-visits-header{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:.25rem 1rem;margin-bottom:1rem}
  .outreach-visits-header h2{margin:0}
  .outreach-visits-zone{font-size:.8125rem}
  .outreach-visits-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem;margin:0}
  .outreach-visit{padding:.875rem 1rem;background:#f5f8f6;border:1px solid var(--line);border-radius:8px}
  .outreach-visit dt{color:var(--muted);font-size:.8125rem;font-weight:600}
  .outreach-visit dd{margin:.25rem 0 0;color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
  .outreach-visits-empty{margin:0}
  @media(max-width:570px){.outreach-fields,.outreach-visits-list{grid-template-columns:1fr}}
`;

const pricingScript = `
  const form = document.querySelector(".outreach-form");
  const toggle = form.elements.showPrices;
  function syncPrices() {
    const transmission = form.elements.transmission.value;
    for (const field of form.querySelectorAll("[data-price]")) {
      const visible = toggle.checked && (transmission === "both" || transmission === field.dataset.price);
      field.hidden = !visible;
      field.querySelector("input").disabled = !visible;
    }
  }
  form.addEventListener("change", syncPrices);
  syncPrices();
`;

const visitDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium", timeStyle: "medium", timeZone: "Europe/London",
});

function visitTime(label: string, timestamp: string) {
  return `<div class="outreach-visit"><dt>${label}</dt>
    <dd><time datetime="${esc(timestamp)}">${esc(visitDate.format(new Date(timestamp)))}</time></dd></div>`;
}

type Errors = Partial<Record<keyof OutreachBrief, string>>;

export function outreachWorkspace(input: {
  activity?: OutreachActivity | null;
  firstVisitedAt?: string | null; lastVisitedAt?: string | null;
  invitation?: { email?: string; evidence?: EmailEvidence; emailStatus?: OutreachEmailStatus; companyName?: string; sent?: boolean; review?: { subject: string; text: string; fingerprint: string; thumbnail?: string; thumbnailNotice?: string }; error?: string };
  id: string; brief: OutreachBrief; editing?: boolean; invitationSent?: boolean; tokenLink?: string; errors?: Errors; failed?: boolean;
}) {
  const { id, brief, editing, tokenLink, errors = {}, failed, invitation } = input;
  const status = outreachStatus(input.activity, Boolean(input.invitationSent || invitation?.sent));
  const existing = Boolean(editing || tokenLink);
  const base = "/admin/outreach/" + id;
  const preview = base + "/preview";
  const nav = {
    section: "outreach" as const, back: "/admin/outreach", backLabel: "Outreach",
    items: [
      ["brief", "School details", existing ? base + "?edit=1" : "/admin/outreach/new"],
      ["website", "Demo website", existing ? base : ""],
      ["email", "Invitation", existing ? base + "/invitation" : ""],
    ] as const,
  };

  if (invitation) {
    const { email = "", sent, review, error, evidence, emailStatus, companyName } = invitation;
    const evidenceFields = `<div class="outreach-fields">
      <label class="outreach-field">Companies House number
        <input name="companyNumber" maxlength="8" required value="${esc(evidence?.companyNumber ?? "")}">
      </label>
      <label class="outreach-field">Page showing the business email
        <input name="emailSource" type="url" maxlength="1000" required value="${esc(evidence?.emailSource ?? "")}">
      </label>
      <label class="outreach-field">Page linking the school to the registered company
        <input name="companySource" type="url" maxlength="1000" required value="${esc(evidence?.companySource ?? "")}">
      </label>
    </div>
    <p class="muted">Use pages on the business’s own website. They can be the same page.</p>
    <label class="outreach-field"><span><input type="checkbox" name="confirmBusinessEmail" value="yes" required>
      I checked that the school’s website links it to this registered company and publishes this exact address as a shared business inbox.</span></label>`;
    const form = `<form class="outreach-form" method="post" enctype="multipart/form-data" action="${base}/invitation">
      <label class="outreach-field">Recipient email
        <input type="email" name="email" value="${esc(email)}" required maxlength="254"${review ? " readonly" : ""}>
      </label>
      ${review ? `<h3>${esc(review.subject)}</h3>
        <p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(review.text)}</p>
        ${review.thumbnailNotice ? `<p role="status">${esc(review.thumbnailNotice)}</p>` : ""}
        ${review.thumbnail ? `<img src="data:image/jpeg;base64,${esc(review.thumbnail)}" alt="Demo thumbnail for the invitation" style="display:block;max-width:min(100%,480px);height:auto;border-radius:8px">
        <input type="hidden" name="reviewed_thumbnail" value="${esc(review.thumbnail)}">` : ""}
        <input type="hidden" name="fingerprint" value="${esc(review.fingerprint)}">
        <div class="outreach-actions"><button class="button" name="action" value="send">Send invitation</button>
        <a href="${base}/invitation">Back</a></div>` :
        `${evidenceFields}<label class="outreach-field" style="margin-top:1rem">Replace automatic demo thumbnail (optional)
          <input type="file" name="thumbnail" accept="image/jpeg,image/png,image/webp" aria-describedby="thumbnail-help">
        </label>
        <p class="muted" id="thumbnail-help">Yotion captures the demo when you review the invitation. To use a different crop, open the <a href="${preview}" target="_blank" rel="noopener noreferrer">demo preview</a>, crop a screenshot to the page header and hero only, then upload it here. Use a JPG, PNG or WebP under 3 MB.</p>
        <div class="outreach-actions" style="margin-top:1rem"><button class="button" name="action" value="review">Review invitation</button></div>`}
    </form>`;
    return customerWorkspaceShell({
      id, school: brief.school, active: "email", status,
      navigation: { ...nav, items: [...nav.items] }, styles: workspaceStyles,
      body: `<section class="panel"><h2>Invitation</h2>
        ${emailStatus ? `<p role="status"><strong>${esc(emailStatus.label)}</strong> · ${esc(emailStatus.detail)}</p>` : ""}
        ${evidence?.companyNumber ? `<p><a href="${companyRegisterUrl(evidence.companyNumber)}" target="_blank" rel="noopener noreferrer">${esc(companyName || "Companies House profile")}</a>
          ${evidence.emailSource ? ` · <a href="${esc(evidence.emailSource)}" target="_blank" rel="noopener noreferrer">Email evidence</a>` : ""}
          ${evidence.companySource ? ` · <a href="${esc(evidence.companySource)}" target="_blank" rel="noopener noreferrer">Company evidence</a>` : ""}</p>` : ""}
        ${error ? `<p class="outreach-error" role="alert">${esc(error)}</p>` : ""}
        ${input.activity?.opted_out ? '<p role="status">This record has opted out of further outreach.</p>' : sent ? `<p role="status">Invitation sent to ${esc(email)}.</p>` : emailStatus?.blocked ? "" : form}
        ${!emailStatus?.blocked && !input.activity?.opted_out && !review ? `<form method="post" action="${base}/invitation" style="margin-top:1rem">
          <button class="outline-button" name="action" value="suppress">Mark as do not contact</button>
        </form>` : ""}
      </section>`,
    });
  }

  if (tokenLink) {
    const { firstVisitedAt, lastVisitedAt } = input;
    const visits = firstVisitedAt && lastVisitedAt
      ? `<dl class="outreach-visits-list">
        ${visitTime("First visit", firstVisitedAt)}
        ${visitTime("Most recent visit", lastVisitedAt)}
      </dl>`
      : '<p class="muted outreach-visits-empty">No visits recorded yet.</p>';
    const questions = input.activity?.questions ?? [];
    const questionPanel = questions.length ? `<section class="panel outreach-visits"><h2>Questions for Yotion</h2>
      ${questions.map(question => `<article class="outreach-visit" style="margin-top:.75rem">
        <a href="mailto:${esc(encodeURIComponent(question.email))}">${esc(question.email)}</a>
        <small class="muted"> · ${esc(visitDate.format(new Date(question.created_at)))}</small>
        <p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(question.message)}</p>
      </article>`).join("")}</section>` : "";
    return customerWorkspaceShell({
      id, school: brief.school, active: "website", status,
      navigation: { ...nav, items: [...nav.items] }, styles: workspaceStyles,
      body: `<section class="next-work"><h2>Next step: Review the demo</h2>
        <p class="muted">Check the school details, lesson options and colours before sharing the demo.</p>
        <div class="outreach-actions"><a class="button" href="${preview}">Open admin preview</a>
        ${input.activity?.order_reference ? '<a href="/admin/orders">Open paid orders</a>' : `<a href="${base}?edit=1">Edit school details</a>`}<a href="${base}/invitation">Invitation</a></div></section>
        <section class="panel" style="margin-top:1rem"><h2>Private demo link</h2>
        <p class="muted">This is the link for the driving school. Anyone with the link can view the demo.</p>
        <a class="outreach-link" href="${esc(tokenLink)}" rel="noreferrer">${esc(tokenLink)}</a>
        </section>
        <section class="panel outreach-visits" aria-labelledby="outreach-visits-title">
          <header class="outreach-visits-header"><h2 id="outreach-visits-title">Demo visits</h2>
            ${firstVisitedAt && lastVisitedAt ? '<span class="muted outreach-visits-zone">UK local time</span>' : ""}
          </header>
          ${visits}
        </section>${questionPanel}`,
    });
  }

  const fieldError = (name: keyof OutreachBrief) =>
    errors[name] ? `<small class="outreach-error" id="${name}-error">${esc(errors[name]!)}</small>` : "";
  const errorAttributes = (name: keyof OutreachBrief) =>
    errors[name] ? ` aria-invalid="true" aria-describedby="${name}-error"` : "";
  const priceField = (mode: "manual" | "automatic") => {
    const key = mode === "manual" ? "manualPrice" : "automaticPrice";
    return `<label class="outreach-field outreach-price" data-price="${mode}">
      ${mode === "manual" ? "Manual" : "Automatic"} hourly price (£)
      <input type="number" name="${key}" min="0.01" max="999.99" step="0.01" inputmode="decimal" value="${esc(brief[key])}"${errorAttributes(key)}>
      ${fieldError(key)}</label>`;
  };
  const body = `<form class="outreach-form" method="post" action="/admin/outreach">
    <input type="hidden" name="id" value="${id}">
    ${brief.businessId ? `<input type="hidden" name="businessId" value="${esc(brief.businessId)}">` : ""}
    ${Object.entries(brief.emailEvidence ?? {}).map(([key, value]) => `<input type="hidden" name="${key}" value="${esc(value)}">`).join("")}
    ${editing ? '<input type="hidden" name="edit" value="1">' : ""}
    ${failed ? '<p class="outreach-error" role="alert">The demo could not be saved. Your details are still here. Please try again.</p>' :
      Object.keys(errors).length ? '<p class="outreach-error" role="alert">Check the highlighted fields and try again.</p>' : ""}
    <fieldset class="panel"><legend>School details</legend><div class="outreach-fields">
      <label class="outreach-field">School name<input name="school" required maxlength="120" value="${esc(brief.school)}"${errorAttributes("school")}>${fieldError("school")}</label>
      <label class="outreach-field">Instructor name <small>Optional</small>
      <input name="instructor" maxlength="120" value="${esc(brief.instructor)}"${errorAttributes("instructor")}>${fieldError("instructor")}</label>
    </div></fieldset>
    <fieldset class="panel"><legend>Lessons and prices</legend>
      <div class="outreach-options" role="group" aria-label="Transmission">
      ${transmissions.map(mode => `<label><input type="radio" name="transmission" value="${mode}" required${mode === brief.transmission ? " checked" : ""}${errorAttributes("transmission")}>${mode[0].toUpperCase() + mode.slice(1)}</label>`).join("")}
      </div>${fieldError("transmission")}
      <label><input type="checkbox" name="showPrices" value="1"${brief.showPrices ? " checked" : ""}> Show lesson prices</label>
      <div class="outreach-fields">${priceField("manual")}${priceField("automatic")}</div>
    </fieldset>
    <fieldset class="panel"><legend>Website colour</legend><div class="outreach-swatches">
      ${BRAND_COLOURS.map(colour => `<label><input type="radio" name="colour" value="${colour}"${colour === brief.colour ? " checked" : ""}${errorAttributes("colour")}>
      <span class="outreach-swatch" aria-hidden="true" style="background:${schoolBrandColours[colour]}"></span>
      ${colour === "green" ? "Green (default)" : colour[0].toUpperCase() + colour.slice(1)}</label>`).join("")}
    </div>${fieldError("colour")}</fieldset>
    <div class="outreach-actions"><button class="button" type="submit">${editing ? "Save demo changes" : "Create demo website"}</button>
    <a href="${editing ? base : "/admin/outreach"}">Cancel</a></div></form>`;
  return customerWorkspaceShell({
    id, school: editing ? brief.school || "Edit school details" : "New outreach", active: "brief",
    status: editing ? status : "Draft", navigation: { ...nav, items: [...nav.items] },
    styles: workspaceStyles, script: pricingScript, body,
  });
}
