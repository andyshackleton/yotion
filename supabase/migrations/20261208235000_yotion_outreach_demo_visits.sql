alter table yotion.outreach
  add column first_visited_at timestamptz,
  add column last_visited_at timestamptz;

create or replace function public.yotion_admin_get_outreach(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'brief', o.brief, 'token', o.demo_token, 'config', w.config,
    'invitation_email', o.invitation_payload->'to'->>0,
    'invitation_sent_at', o.invitation_sent_at,
    'legacy_invitation_pending', o.invitation_payload is not null and not (o.invitation_payload ? 'html'),
    'first_visited_at', o.first_visited_at, 'last_visited_at', o.last_visited_at
  )
  from yotion.outreach o join yotion.websites w on w.id = o.website_id
  where o.id = p_id;
$$;

create function public.yotion_record_outreach_demo_visit(p_hash text)
returns void language sql security definer set search_path = '' as $$
  update yotion.outreach o
  set first_visited_at = least(o.first_visited_at, statement_timestamp()),
      last_visited_at = greatest(o.last_visited_at, statement_timestamp())
  from yotion.websites w
  where o.demo_hash = p_hash and o.website_id = w.id and w.status = 'draft';
$$;

revoke execute on function public.yotion_record_outreach_demo_visit(text) from public, anon, authenticated;
grant execute on function public.yotion_record_outreach_demo_visit(text) to service_role;
