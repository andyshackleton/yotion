alter table yotion.outreach
  add column invitation_payload jsonb,
  add column invitation_started_at timestamptz,
  add column invitation_sent_at timestamptz,
  add column invitation_message_id text;

create or replace function public.yotion_admin_get_outreach(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'brief', o.brief, 'token', o.demo_token, 'config', w.config,
    'invitation_email', o.invitation_payload->'to'->>0,
    'invitation_sent_at', o.invitation_sent_at
  )
  from yotion.outreach o join yotion.websites w on w.id = o.website_id
  where o.id = p_id;
$$;

create function public.yotion_admin_outreach_queue()
returns table (id uuid, school_name text, invitation_sent_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.id, w.school_name, o.invitation_sent_at
  from yotion.outreach o join yotion.websites w on w.id = o.website_id
  order by o.created_at desc;
$$;

create function public.yotion_admin_claim_outreach_invitation(p_id uuid, p_payload jsonb)
returns boolean language sql security definer set search_path = '' as $$
  with claimed as (
    update yotion.outreach
    set invitation_payload = p_payload,
        invitation_started_at = coalesce(invitation_started_at, now())
    where id = p_id and invitation_sent_at is null
      and (invitation_payload is null or (
        invitation_payload = p_payload and invitation_started_at > now() - interval '23 hours'
      ))
    returning id
  )
  select exists (select 1 from claimed);
$$;

create function public.yotion_admin_finish_outreach_invitation(p_id uuid, p_message_id text)
returns boolean language sql security definer set search_path = '' as $$
  with sent as (
    update yotion.outreach
    set invitation_sent_at = coalesce(invitation_sent_at, now()),
        invitation_message_id = p_message_id
    where id = p_id and invitation_started_at is not null
      and (invitation_message_id is null or invitation_message_id = p_message_id)
    returning id
  )
  select exists (select 1 from sent);
$$;

revoke execute on function public.yotion_admin_outreach_queue(),
  public.yotion_admin_claim_outreach_invitation(uuid,jsonb),
  public.yotion_admin_finish_outreach_invitation(uuid,text) from public, anon, authenticated;
grant execute on function public.yotion_admin_outreach_queue(),
  public.yotion_admin_claim_outreach_invitation(uuid,jsonb),
  public.yotion_admin_finish_outreach_invitation(uuid,text) to service_role;
