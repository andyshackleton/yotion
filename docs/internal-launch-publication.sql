create or replace function public.yotion_admin_publish_internal_launch(p_website_id uuid,p_expected_config jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 update yotion.websites w set status='published',updated_at=now()
 where w.id=p_website_id and public.yotion_internal_launch_account(w.id)
 and w.config=p_expected_config and coalesce(w.config->'contact'->>'email','') like '%@%'
 and exists(select 1 from yotion.website_domains d where d.website_id=w.id and d.is_primary and d.verification_status='verified');
 return found;
end $$;
revoke all on function public.yotion_admin_publish_internal_launch(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.yotion_admin_publish_internal_launch(uuid,jsonb) to service_role;