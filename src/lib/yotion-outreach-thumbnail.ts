import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import sharp from "sharp";
import { adminBaseUrl } from "./yotion-admin-url";

export async function captureOutreachThumbnail(id: string, session: string): Promise<string> {
  const preview = new URL("/admin/outreach/" + encodeURIComponent(id) + "/preview", adminBaseUrl());
  const browser = await puppeteer.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath(),
    headless: "shell",
    defaultViewport: { width: 1152, height: 900 },
    timeout: 10000,
    protocolTimeout: 12000,
  });

  try {
    await browser.setCookie({
      name: "yotion_admin", value: session, domain: preview.hostname, path: "/admin",
      secure: true, httpOnly: true, sameSite: "Lax",
    });
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on("request", request => {
      const url = new URL(request.url());
      const kind = request.resourceType();
      const asset = url.origin === preview.origin &&
        /^\/(?:_next\/static\/|shared-media\/|images\/|api\/shared-media\/)/.test(url.pathname);
      const font = (url.origin === "https://fonts.googleapis.com" && kind === "stylesheet") ||
        (url.origin === "https://fonts.gstatic.com" && kind === "font");
      const allowed = request.method() === "GET" &&
        (request.isNavigationRequest() ? url.href === preview.href : asset || font || url.protocol === "data:");
      return allowed ? request.continue() : request.abort();
    });
    const response = await page.goto(preview.href, { waitUntil: "networkidle0", timeout: 12000 });
    if (!response?.ok()) throw new Error("Admin demo preview unavailable");
    const hero = await page.waitForSelector(".sample-hero", { timeout: 5000 });
    if (!hero) throw new Error("Demo hero is missing");
    await page.waitForFunction(() => {
      const image = document.querySelector<HTMLImageElement>(".sample-hero img");
      return !image || (image.complete && image.naturalWidth > 0);
    }, { timeout: 5000 });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const screenshot = await hero.screenshot({ type: "jpeg", quality: 88 });
    return (await sharp(screenshot)
      .resize({ width: 720, height: 600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80 }).toBuffer()).toString("base64");
  } finally {
    await browser.close();
  }
}
