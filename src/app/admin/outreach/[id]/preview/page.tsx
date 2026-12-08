import { notFound, redirect } from "next/navigation";
import { OutreachDemo } from "../../../../../components/driving-school/OutreachDemo";
import { isAdmin } from "../../../../../lib/yotion-admin-auth";
import { getOutreach, outreachIdPattern } from "../../../../../lib/yotion-outreach";
import { isWebsiteConfig } from "../../../../../lib/yotion-website-config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin demo preview", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) redirect("/admin/login");
  const { id } = await params;
  if (!outreachIdPattern.test(id)) notFound();
  const record = await getOutreach(id);
  if (!record || !isWebsiteConfig(record.config)) notFound();
  return <OutreachDemo config={record.config} adminBack={"/admin/outreach/" + id} />;
}
