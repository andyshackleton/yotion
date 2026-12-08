create or replace function public.yotion_resolve_published_website_domain(p_hostname text)
returns jsonb language sql stable set search_path='' as $$
 select (to_jsonb(w)-'access_hash'-'request_id') || jsonb_build_object('primary_hostname',(select p.hostname from yotion.website_domains p where p.website_id=w.id and p.is_primary and p.verification_status='verified'))
 from yotion.website_domains d join yotion.websites w on w.id=d.website_id
 where d.hostname=lower(trim(p_hostname)) and d.verification_status='verified' and w.status='published'
 and (public.yotion_internal_launch_account(w.id) or exists(select 1 from yotion.paid_orders o where o.website_id=w.id and left(o.stripe_session_id,8)='cs_live_')) limit 1
$$;
