import { DemoVisit } from "./DemoVisit";
import { notFound } from "next/navigation";
import { OutreachDemo } from "../../../../components/driving-school/OutreachDemo";
import { db, hashToken } from "../../../../lib/yotion-db";
import { isWebsiteConfig } from "../../../../lib/yotion-website-config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Private website demo", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) notFound();
  const { data, error } = await db().rpc("yotion_get_outreach_demo", { p_hash: hashToken(token) });
  if (error) throw error;
  if (!isWebsiteConfig(data)) notFound();
  return <><DemoVisit key={token} /><OutreachDemo config={data} /></>;
}
