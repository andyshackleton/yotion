create function public.yotion_order_setup_is_conversion(p_token uuid) returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from yotion.order_setup s join yotion.demo_conversion_intents i on i.stripe_session_id=s.stripe_session_id where s.access_token=p_token and i.consumed_at is not null);
$$;
revoke all on function public.yotion_order_setup_is_conversion(uuid) from public,anon,authenticated;
grant execute on function public.yotion_order_setup_is_conversion(uuid) to service_role;