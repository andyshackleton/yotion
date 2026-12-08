create or replace function public.yotion_live_paid_eligibility(p_website_id uuid)
returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from yotion.paid_orders o where o.website_id=p_website_id and left(o.stripe_session_id,8)='cs_live_' and o.plan in ('essential','managed') and o.stripe_subscription_id like 'sub_%' and o.amount_paid>0)
$$;
revoke all on function public.yotion_live_paid_eligibility(uuid) from public,anon,authenticated;
grant execute on function public.yotion_live_paid_eligibility(uuid) to service_role;
create or replace function public.yotion_admin_publish_reviewed(p_website_id uuid,p_expected_config jsonb)
returns boolean language plpgsql set search_path='' as $$
begin
 update yotion.websites w set status='published',updated_at=now()
 where w.id=p_website_id and w.config=p_expected_config and coalesce(w.config->'contact'->>'email','') like '%@%'
 and (public.yotion_live_paid_eligibility(w.id) or public.yotion_internal_launch_account(w.id))
 and exists(select 1 from yotion.website_domains d where d.website_id=w.id and d.is_primary and d.verification_status='verified');
 return found;
end $$;
revoke all on function public.yotion_admin_publish_reviewed(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.yotion_admin_publish_reviewed(uuid,jsonb) to service_role;
