begin;

create function public.yotion_admin_outreach_reconciliation_source(p_website_id uuid, p_order_reference uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('brief', a.brief, 'details', s.details, 'plan', o.plan)
  from yotion.paid_orders o
  join yotion.order_setup s on s.stripe_session_id = o.stripe_session_id
  join yotion.outreach_checkout_intents i on i.stripe_session_id = o.stripe_session_id
  join yotion.outreach a on a.id = i.outreach_id and a.website_id = o.website_id
  join yotion.websites w on w.id = o.website_id
  where w.id = p_website_id and o.order_reference = p_order_reference
    and w.status = 'draft' and s.submitted_at is not null
    and w.config->>'announcement' = 'Private website demo prepared by Yotion';
$$;

create function public.yotion_admin_accept_outreach_reconciliation(
  p_website_id uuid, p_order_reference uuid, p_expected_config jsonb,
  p_expected_source jsonb, p_config jsonb
)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  current_config jsonb;
begin
  select w.config into current_config from yotion.websites w
  where w.id = p_website_id and w.status = 'draft'
  for update;
  if not found or current_config is distinct from p_expected_config then return false; end if;

  perform 1 from yotion.order_setup s
  join yotion.paid_orders o on o.stripe_session_id = s.stripe_session_id
  where o.order_reference = p_order_reference and o.website_id = p_website_id
  for update of s;
  if not found or p_expected_source is null or
    public.yotion_admin_outreach_reconciliation_source(p_website_id, p_order_reference)
      is distinct from p_expected_source then return false; end if;

  return public.yotion_admin_save_website_by_id(p_website_id, p_config);
end;
$$;

revoke all on function public.yotion_admin_outreach_reconciliation_source(uuid, uuid) from public, anon, authenticated;
revoke all on function public.yotion_admin_accept_outreach_reconciliation(uuid, uuid, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.yotion_admin_outreach_reconciliation_source(uuid, uuid) to service_role;
grant execute on function public.yotion_admin_accept_outreach_reconciliation(uuid, uuid, jsonb, jsonb, jsonb) to service_role;

commit;
