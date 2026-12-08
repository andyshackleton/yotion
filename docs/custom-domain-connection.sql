create or replace function public.yotion_admin_reserve_custom_domain(p_website_id uuid,p_hostname text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_hostname is null or length(p_hostname)>253 or p_hostname !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z]{2,63}$' or p_hostname ~ '(^|[.])(yotion[.]co[.]uk|vercel[.]app)$' then return false; end if;
 perform 1 from yotion.websites where id=p_website_id for update;
 if not found or not exists(select 1 from yotion.paid_orders where website_id=p_website_id and left(stripe_session_id,8) in ('cs_live_','cs_test_')) then return false; end if;
 if exists(select 1 from yotion.website_domains where hostname=p_hostname and website_id=p_website_id and domain_type='custom') then return true; end if;
 insert into yotion.website_domains(website_id,hostname,domain_type,is_primary) values(p_website_id,p_hostname,'custom',false) on conflict do nothing;
 return found;
end $$;
create or replace function public.yotion_admin_verify_custom_domain(p_website_id uuid,p_hostname text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 update yotion.website_domains set verification_status='verified',updated_at=now() where website_id=p_website_id and hostname=p_hostname and domain_type='custom';
 return found;
end $$;
revoke all on function public.yotion_admin_reserve_custom_domain(uuid,text),public.yotion_admin_verify_custom_domain(uuid,text) from public,anon,authenticated;
grant execute on function public.yotion_admin_reserve_custom_domain(uuid,text),public.yotion_admin_verify_custom_domain(uuid,text) to service_role;
