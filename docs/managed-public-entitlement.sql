create or replace function public.yotion_website_managed_entitlement(p_website_id uuid)
returns boolean language sql stable set search_path='' as $$
 select public.yotion_internal_launch_account(p_website_id) or exists(select 1 from yotion.paid_orders where website_id=p_website_id and plan='managed' and left(stripe_session_id,8)='cs_live_')
$$;
revoke all on function public.yotion_website_managed_entitlement(uuid) from public,anon,authenticated;
grant execute on function public.yotion_website_managed_entitlement(uuid) to service_role;
