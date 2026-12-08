import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../lib/yotion-db";
import { isWebsiteConfig } from "../../../lib/yotion-website-config";

const tenantHost = /^([a-z0-9-]+[.])+[a-z]{2,63}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const fields = [
  ["learner-name", "Name", 100],
  ["learner-email", "Email", 254],
  ["pickup", "Pickup area", 100],
  ["experience", "Experience", 80],
  ["time", "Preferred lesson times", 420],
  ["learner-notes", "Notes", 1000],
] as const;

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] || c));
function enquiryHtml(school: string, values: string[]) {
  const [name,email,pickup,experience,times,notes] = values;
  const safe = (v: string) => escapeHtml(v || "Not provided");
  const row = (label: string, value: string) => '<tr><td style="padding:10px 0;border-bottom:1px solid #e2e8e4"><div style="font-size:12px;color:#52665b;margin-bottom:4px">'+label+'</div><div style="font-size:15px;color:#172e2b">'+safe(value)+'</div></td></tr>';
  const availability = times.split(";").map(x=>x.trim()).filter(Boolean).map(x=>'<div style="padding:5px 0">'+safe(x)+'</div>').join("") || "Not specified";
  return '<!doctype html><html lang="en"><body style="margin:0;background:#f0f2f4;font-family:Arial,sans-serif;color:#172e2b"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #dce6dd;border-radius:12px"><tr><td style="background:#203a34;color:#ffffff;padding:24px"><div style="font-size:19px;font-weight:bold">Yotion</div><div style="font-size:12px;margin-top:5px">Website enquiries</div></td></tr><tr><td style="padding:24px"><div style="font-size:12px;color:#52665b">'+safe(school)+'</div><h1 style="font-size:25px;margin:8px 0 12px">New driving lesson enquiry</h1><p style="font-size:15px;line-height:1.5">A prospective learner has contacted you through your website. Reply to this email to get in touch directly.</p><h2 style="font-size:17px;margin:24px 0 4px">Learner details</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0">'+row("Name",name)+row("Email address",email)+row("Pickup area",pickup)+row("Driving experience",experience)+'</table><h2 style="font-size:17px;margin:24px 0 8px">Preferred lesson times</h2><div style="background:#edf3ef;padding:12px 16px;font-size:15px;line-height:1.5">'+availability+'</div><h2 style="font-size:17px;margin:24px 0 8px">Additional notes</h2><p style="font-size:15px;line-height:1.6;white-space:pre-wrap">'+safe(notes)+'</p><p style="margin:24px 0"><a href="mailto:'+escapeHtml(encodeURIComponent(email))+'" style="display:inline-block;background:#175e4c;color:#ffffff;padding:13px 22px;text-decoration:none;border-radius:7px;font-weight:bold">Reply to learner</a></p><p style="font-size:12px;color:#52665b">This is an enquiry, not a confirmed lesson booking.</p></td></tr><tr><td style="padding:18px 24px;border-top:1px solid #dce6dd;font-size:12px;color:#52665b">Delivered by <a href="https://yotion.co.uk" style="color:#175e4c">Yotion</a> · Your managed online presence</td></tr></table></td></tr></table></body></html>';
}

export async function POST(request: NextRequest) {
  const hostname = (request.headers.get("host") || "").toLowerCase();
  if (!tenantHost.test(hostname) || request.headers.get("origin") !== `https://${hostname}`) {
    return NextResponse.json({ error: "Website not available." }, { status: 404 });
  }

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ error: "Invalid enquiry." }, { status: 415 });
  }
  const raw = await request.text();
  if (raw.length > 5000) return NextResponse.json({ error: "Enquiry is too long." }, { status: 413 });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid enquiry." }, { status: 400 });
  }
  if (body?.["enquiry-website"]) return NextResponse.json({ ok: true });
  const values = fields.map(([key, , limit]) => {
    const value = body?.[key];
    return typeof value === "string" ? value.trim().slice(0, limit) : "";
  });
  const [name, email, pickup] = values;
  if (!name || !emailPattern.test(email) || !pickup) {
    return NextResponse.json({ error: "Enter your name, email and pickup area." }, { status: 400 });
  }

  try {
    const { data: site, error } = await db().rpc("yotion_resolve_published_website_domain", { p_hostname: hostname });
    if (error) throw error;
    if (!site) return NextResponse.json({ error: "Website not available." }, { status: 404 });

    const recipient = (isWebsiteConfig(site.config) ? site.config.contact.email : String(site.contact_email || "")).trim();
    if (!emailPattern.test(recipient) || !process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: "Enquiries are temporarily unavailable." }, { status: 503 });
    }
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Yotion Enquiries <hello@yotion.co.uk>",
        to: [recipient],
        reply_to: email,
        subject: "New driving lesson enquiry",
        html: enquiryHtml(isWebsiteConfig(site.config) ? site.config.branding.schoolName : String(site.school_name || "Driving school"), values),
        text: fields.map(([, label], index) => `${label}: ${values[index] || "Not provided"}`).join("\n"),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Resend returned ${response.status}`);
    const accepted = await response.json();
    if (typeof accepted.id !== "string" || !accepted.id) throw new Error("Resend returned no message identifier");
    console.info("Website enquiry accepted by Resend", { websiteId: site.id, messageId: accepted.id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Live school enquiry delivery failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "The enquiry could not be sent." }, { status: 502 });
  }
}
