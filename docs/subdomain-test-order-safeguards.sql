create or replace function public.yotion_resolve_published_website_domain(p_hostname text)
returns jsonb language sql stable set search_path='' as $$
 select to_jsonb(w)-'access_hash'-'request_id' from yotion.website_domains d join yotion.websites w on w.id=d.website_id
 where d.hostname=lower(trim(p_hostname)) and d.verification_status='verified' and w.status='published'
 and exists(select 1 from yotion.paid_orders o where o.website_id=w.id and left(o.stripe_session_id,8)='cs_live_') limit 1
$$;
create or replace function public.yotion_admin_reserve_subdomain(p_website_id uuid,p_label text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare h text := lower(trim(p_label)) || '.yotion.co.uk';
begin
 if p_label is null or lower(trim(p_label)) !~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$' or lower(trim(p_label)) in ('www','sample','demo','admin','api','mail','smtp','autodiscover','ftp','status','support','assets') then return false; end if;
 perform 1 from yotion.websites where id=p_website_id for update;
 if not found or not exists(select 1 from yotion.paid_orders where website_id=p_website_id and left(stripe_session_id,8) in ('cs_live_','cs_test_')) then return false; end if;
 if exists(select 1 from yotion.website_domains where hostname=h and website_id=p_website_id and domain_type='yotion_subdomain') then return true; end if;
 if exists(select 1 from yotion.website_domains where website_id=p_website_id and domain_type='yotion_subdomain') then return false; end if;
 insert into yotion.website_domains(website_id,hostname,domain_type,is_primary)
 values(p_website_id,h,'yotion_subdomain',not exists(select 1 from yotion.website_domains where website_id=p_website_id and is_primary))
 on conflict do nothing;
 return found;
end $$;
grant insert on yotion.website_domains to service_role;
revoke all on function public.yotion_admin_reserve_subdomain(uuid,text) from public,anon,authenticated;
grant execute on function public.yotion_admin_reserve_subdomain(uuid,text) to service_role;
