create function public.yotion_prepare_approved_demo_delivery(p_request_id uuid) returns boolean language plpgsql set search_path='' as $$
declare w yotion.websites%rowtype; s text;
begin
select status into s from yotion.demo_requests where id=p_request_id for update;
if not found or s not in ('received','reviewing','preparing','ready') then return false; end if;
select * into w from yotion.websites where request_id=p_request_id for update;
if not found or w.config is null or not exists(select 1 from yotion.demo_reviews r where r.request_id=p_request_id and r.website_id=w.id and r.reviewed_config=w.config and r.approved_at is not null and r.checks=array[true,true,true,true]) then return false; end if;
update yotion.websites set status='published',updated_at=now() where id=w.id;
return public.yotion_admin_update_demo_request(p_request_id,'ready','Approved demonstration prepared for private delivery',null);
end $$;
revoke all on function public.yotion_prepare_approved_demo_delivery(uuid) from public,anon,authenticated;
grant execute on function public.yotion_prepare_approved_demo_delivery(uuid) to service_role;