create or replace function public.yotion_internal_launch_account(p_website_id uuid)
returns boolean language sql immutable set search_path='' as $$ select p_website_id='5cab0804-4d72-4991-8962-8b4d6dfb6788'::uuid $$;
revoke all on function public.yotion_internal_launch_account(uuid) from public,anon,authenticated;
grant execute on function public.yotion_internal_launch_account(uuid) to service_role;
create or replace function public.yotion_resolve_published_website_domain(p_hostname text)
returns jsonb language sql stable set search_path='' as $$
 select to_jsonb(w)-'access_hash'-'request_id' from yotion.website_domains d join yotion.websites w on w.id=d.website_id
 where d.hostname=lower(trim(p_hostname)) and d.verification_status='verified' and w.status='published'
 and (public.yotion_internal_launch_account(w.id) or exists(select 1 from yotion.paid_orders o where o.website_id=w.id and left(o.stripe_session_id,8)='cs_live_')) limit 1
$$;
update yotion.website_domains set is_primary=false where website_id='5cab0804-4d72-4991-8962-8b4d6dfb6788' and is_primary;
update yotion.website_domains set is_primary=true where website_id='5cab0804-4d72-4991-8962-8b4d6dfb6788' and hostname='greenlanedriving.co.uk' and verification_status='verified';
