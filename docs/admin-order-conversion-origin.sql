create function public.yotion_admin_order_conversion(p_reference uuid) returns uuid language sql stable security definer set search_path='' as $$
select request_id from yotion.demo_conversion_intents where order_reference=p_reference and consumed_at is not null;
$$;
revoke all on function public.yotion_admin_order_conversion(uuid) from public,anon,authenticated;
grant execute on function public.yotion_admin_order_conversion(uuid) to service_role;