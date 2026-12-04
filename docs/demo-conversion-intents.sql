create table yotion.demo_conversion_intents (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references yotion.demo_requests(id) on delete restrict,
 website_id uuid not null references yotion.websites(id) on delete restrict,
 plan text not null check(plan in ('essential','managed')),
 live_mode boolean not null,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '24 hours'),
 consumed_at timestamptz,
 stripe_session_id text unique references yotion.paid_orders(stripe_session_id),
 order_reference uuid references yotion.paid_orders(order_reference),
 check(expires_at>created_at),
 check((consumed_at is null and stripe_session_id is null and order_reference is null) or (consumed_at is not null and stripe_session_id is not null and order_reference is not null))
);
create unique index demo_conversion_consumed_website on yotion.demo_conversion_intents(website_id,live_mode) where consumed_at is not null;
alter table yotion.demo_conversion_intents enable row level security;
revoke all on yotion.demo_conversion_intents from public,anon,authenticated;
grant select,insert,update on yotion.demo_conversion_intents to service_role;
create function public.yotion_create_demo_conversion_intent(p_request_id uuid,p_plan text,p_live_mode boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare wid uuid; result uuid;
begin
 perform 1 from yotion.demo_requests where id=p_request_id and status in ('ready','sent','approved') for update;
 if not found then raise exception 'Demonstration not eligible'; end if;
 select id into wid from yotion.websites where request_id=p_request_id and status='published';
 if wid is null then raise exception 'Demonstration not ready'; end if;
 if exists(select 1 from yotion.paid_orders where website_id=wid) then raise exception 'Website already associated'; end if;
 insert into yotion.demo_conversion_intents(request_id,website_id,plan,live_mode) values(p_request_id,wid,p_plan,p_live_mode) returning id into result;
 return result;
end $$;
revoke all on function public.yotion_create_demo_conversion_intent(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.yotion_create_demo_conversion_intent(uuid,text,boolean) to service_role;