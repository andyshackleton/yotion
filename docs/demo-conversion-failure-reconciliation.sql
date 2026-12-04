create table yotion.demo_conversion_failures (
 stripe_session_id text primary key,
 stripe_event_id text not null,
 conversion_reference text not null,
 stripe_subscription_id text not null,
 plan text not null check(plan in ('essential','managed')),
 amount_paid integer not null,
 live_mode boolean not null,
 failure_reason text not null,
 first_seen_at timestamptz not null default now(),
 last_seen_at timestamptz not null default now(),
 attempts integer not null default 1,
 resolved_at timestamptz
);
alter table yotion.demo_conversion_failures enable row level security;
revoke all on yotion.demo_conversion_failures from public,anon,authenticated;
grant select,insert,update on yotion.demo_conversion_failures to service_role;
create function public.yotion_record_conversion_failure(p_session text,p_event text,p_reference text,p_subscription text,p_plan text,p_amount integer,p_live boolean,p_reason text) returns void language sql security definer set search_path='' as $$
insert into yotion.demo_conversion_failures(stripe_session_id,stripe_event_id,conversion_reference,stripe_subscription_id,plan,amount_paid,live_mode,failure_reason)
values(p_session,p_event,left(p_reference,200),p_subscription,p_plan,p_amount,p_live,left(p_reason,200))
on conflict(stripe_session_id) do update set last_seen_at=now(),attempts=yotion.demo_conversion_failures.attempts+1,failure_reason=excluded.failure_reason where yotion.demo_conversion_failures.resolved_at is null;
$$;
create function public.yotion_resolve_conversion_failure(p_session text) returns void language sql security definer set search_path='' as $$
update yotion.demo_conversion_failures set resolved_at=now() where stripe_session_id=p_session and resolved_at is null and exists(select 1 from yotion.demo_conversion_intents where stripe_session_id=p_session and consumed_at is not null);
$$;
create function public.yotion_admin_conversion_failures() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_agg(to_jsonb(f) order by first_seen_at desc),'[]'::jsonb) from yotion.demo_conversion_failures f where resolved_at is null;
$$;
revoke all on function public.yotion_record_conversion_failure(text,text,text,text,text,integer,boolean,text),public.yotion_resolve_conversion_failure(text),public.yotion_admin_conversion_failures() from public,anon,authenticated;
grant execute on function public.yotion_record_conversion_failure(text,text,text,text,text,integer,boolean,text),public.yotion_resolve_conversion_failure(text),public.yotion_admin_conversion_failures() to service_role;