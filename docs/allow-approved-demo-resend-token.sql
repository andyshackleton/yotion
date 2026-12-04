create or replace function public.yotion_issue_delivery_progress_token(p_request_id uuid,p_token_hash text) returns boolean language plpgsql security definer set search_path='' as $$
begin
if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' then return false; end if;
if not exists(select 1 from yotion.demo_requests r join yotion.websites w on w.request_id=r.id join yotion.demo_reviews v on v.request_id=r.id and v.website_id=w.id where r.id=p_request_id and r.status in ('ready','sent') and w.status='published' and v.approved_at is not null and v.reviewed_config=w.config and v.checks=array[true,true,true,true]) then return false; end if;
insert into yotion.access_tokens(request_id,token_hash,expires_at) values(p_request_id,p_token_hash,now()+interval '7 days') on conflict(token_hash) do nothing;
return exists(select 1 from yotion.access_tokens where request_id=p_request_id and token_hash=p_token_hash and revoked_at is null and expires_at>now());
end $$;
revoke all on function public.yotion_issue_delivery_progress_token(uuid,text) from public,anon,authenticated;
grant execute on function public.yotion_issue_delivery_progress_token(uuid,text) to service_role;