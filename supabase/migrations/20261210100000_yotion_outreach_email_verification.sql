begin;

alter table yotion.outreach add column email_verification jsonb;

create function public.yotion_admin_outreach_email_suppressed(
  p_school text, p_email text, p_company_number text, p_id uuid
) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from yotion.outreach o
    where o.opted_out_at is not null and (
      o.id = p_id
      or (nullif(regexp_replace(lower(p_school), '[^[:alnum:]]', '', 'g'), '') is not null
        and regexp_replace(lower(o.brief->>'school'), '[^[:alnum:]]', '', 'g') = regexp_replace(lower(p_school), '[^[:alnum:]]', '', 'g'))
      or (nullif(btrim(p_email), '') is not null
        and lower(btrim(p_email)) in (lower(btrim(o.invitation_payload->'to'->>0)), o.email_verification->>'email', o.brief#>>'{emailEvidence,email}'))
      or (nullif(p_company_number, '') is not null and p_company_number in (o.email_verification->>'companyNumber', o.brief#>>'{emailEvidence,companyNumber}'))
    )
  );
$$;

create function public.yotion_admin_outreach_email_verification(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when o.email_verification->>'school' = o.brief->>'school' then o.email_verification end
  from yotion.outreach o where o.id = p_id;
$$;

create function public.yotion_admin_verify_outreach_email(
  p_id uuid, p_evidence jsonb
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if public.yotion_admin_outreach_email_suppressed(
    p_evidence->>'school', p_evidence->>'email', p_evidence->>'companyNumber', p_id
  ) then return false; end if;
  update yotion.outreach o
  set email_verification = p_evidence || jsonb_build_object('verifiedAt', now())
  where o.id = p_id
    and o.brief->>'school' = p_evidence->>'school'
    and o.opted_out_at is null and o.invitation_sent_at is null
    and (o.invitation_payload is null or lower(btrim(o.invitation_payload->'to'->>0)) = p_evidence->>'email');
  return found;
end;
$$;

create function public.yotion_admin_suppress_outreach(p_id uuid)
returns boolean language sql security definer set search_path = '' as $$
  with suppressed as (
    update yotion.outreach set opted_out_at = coalesce(opted_out_at, now())
    where id = p_id returning id
  ) select exists(select 1 from suppressed);
$$;

create or replace function public.yotion_admin_claim_outreach_invitation(p_id uuid, p_payload jsonb)
returns boolean language sql security invoker set search_path = '' as $$
  select false;
$$;

create function public.yotion_admin_claim_outreach_invitation(p_id uuid, p_payload jsonb, p_evidence jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare recipient text := lower(btrim(p_payload->'to'->>0));
        target yotion.outreach%rowtype;
begin
  if recipient is null or recipient = '' then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended('yotion-outreach-recipient:' || recipient, 0));
  select * into target from yotion.outreach where id = p_id for update;
  if not found or (target.email_verification - 'verifiedAt') is distinct from p_evidence
    or target.email_verification->>'email' is distinct from recipient
    or target.email_verification->>'school' is distinct from target.brief->>'school'
    or public.yotion_admin_outreach_email_suppressed(
      target.brief->>'school', recipient, target.email_verification->>'companyNumber', p_id
    ) then return false; end if;

  update yotion.outreach set invitation_payload = p_payload, invitation_started_at = coalesce(invitation_started_at, now())
  where id = p_id and opted_out_at is null and invitation_sent_at is null
    and (invitation_payload is null or (invitation_payload = p_payload and invitation_started_at > now() - interval '23 hours'));
  return found;
end;
$$;

revoke all on function public.yotion_admin_claim_outreach_invitation(uuid,jsonb,jsonb),
  public.yotion_admin_suppress_outreach(uuid),
  public.yotion_admin_outreach_email_suppressed(text,text,text,uuid),
  public.yotion_admin_outreach_email_verification(uuid), public.yotion_admin_verify_outreach_email(uuid,jsonb)
  from public, anon, authenticated;
grant execute on function public.yotion_admin_claim_outreach_invitation(uuid,jsonb,jsonb),
  public.yotion_admin_suppress_outreach(uuid),
  public.yotion_admin_outreach_email_suppressed(text,text,text,uuid),
  public.yotion_admin_outreach_email_verification(uuid), public.yotion_admin_verify_outreach_email(uuid,jsonb)
  to service_role;

commit;
