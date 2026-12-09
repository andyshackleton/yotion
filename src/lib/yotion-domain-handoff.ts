import { db } from "./yotion-db";

export type DomainHandoff = {
  order_reference: string;
  website_id: string;
  review_hostname: string | null;
  live_hostname: string | null;
  hostname: string | null;
  dns_provider: string | null;
  invited_at: string | null;
};

export async function readDomainHandoffs(token: string | null, references: string[] | null): Promise<DomainHandoff[]> {
  const { data, error } = await db().rpc("yotion_order_domain_handoffs", {
    p_token: token, p_references: references,
  });
  if (error) throw error;
  return data ?? [];
}

export function domainHandoffStatus(handoff: DomainHandoff) {
  if (handoff.live_hostname) return "Launched on custom domain";
  if (handoff.invited_at) return "Ready for Yotion";
  return handoff.hostname ? "Waiting for DNS access" : "Waiting for domain details";
}
