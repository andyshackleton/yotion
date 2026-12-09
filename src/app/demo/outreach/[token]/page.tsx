import { OutreachOffer } from "../../../../components/driving-school/OutreachOffer";
import { outreachDemoLink } from "../../../../lib/yotion-outreach";
import { DemoVisit } from "./DemoVisit";
import { notFound } from "next/navigation";
import { OutreachDemo } from "../../../../components/driving-school/OutreachDemo";
import { db, hashToken } from "../../../../lib/yotion-db";
import { isWebsiteConfig } from "../../../../lib/yotion-website-config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Private website demo", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default async function Page({ params, searchParams }: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ offer?: string | string[] }>;
}) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) notFound();
  const { data, error } = await db().rpc("yotion_get_outreach_demo", { p_hash: hashToken(token) });
  if (error) throw error;
  if (!isWebsiteConfig(data)) notFound();
  const { data: offer, error: offerError } = await db().rpc("yotion_get_outreach_offer", { p_hash: hashToken(token) });
  if (offerError) console.error("Yotion outreach offer unavailable", offerError.code);
  const { offer: result } = await searchParams;
  const action = new URL(outreachDemoLink(token)).pathname + "/offer";
  return <>
    <DemoVisit key={token} />
    <OutreachDemo config={data} />
    {offer && <OutreachOffer action={action} optedOut={offer.opted_out} purchased={offer.purchased}
      result={typeof result === "string" ? result : undefined} />}
  </>;
}
