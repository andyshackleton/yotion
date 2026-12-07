create or replace function public.yotion_admin_verify_subdomain(p_website_id uuid,p_hostname text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 update yotion.website_domains set verification_status='verified',updated_at=now()
 where website_id=p_website_id and hostname=p_hostname and domain_type='yotion_subdomain';
 return found;
end $$;
grant update (verification_status,updated_at) on yotion.website_domains to service_role;
revoke all on function public.yotion_admin_verify_subdomain(uuid,text) from public,anon,authenticated;
grant execute on function public.yotion_admin_verify_subdomain(uuid,text) to service_role;