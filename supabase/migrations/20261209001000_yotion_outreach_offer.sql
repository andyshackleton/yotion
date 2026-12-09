alter table yotion.outreach add column opted_out_at timestamptz;

create table yotion.outreach_questions (
  id uuid primary key default gen_random_uuid(),
  outreach_id uuid not null references yotion.outreach(id),
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table yotion.outreach_checkout_intents (
  id uuid primary key default gen_random_uuid(),
  outreach_id uuid not null references yotion.outreach(id),
  plan text not null check (plan in ('essential','managed')),
  created_at timestamptz not null default now(),
  stripe_session_id text unique references yotion.paid_orders(stripe_session_id)
);

alter table yotion.outreach_questions enable row level security;
alter table yotion.outreach_checkout_intents enable row level security;
revoke all on yotion.outreach_questions, yotion.outreach_checkout_intents from public, anon, authenticated;

create function public.yotion_get_outreach_offer(p_hash text)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('opted_out', o.opted_out_at is not null, 'purchased',
    exists(select 1 from yotion.paid_orders where website_id=o.website_id))
  from yotion.outreach o join yotion.websites w on w.id=o.website_id
  where o.demo_hash=p_hash and w.status='draft';
$$;

create function public.yotion_outreach_opt_out(p_hash text)
returns boolean language sql security definer set search_path='' as $$
  with stopped as (
    update yotion.outreach set opted_out_at=coalesce(opted_out_at,now())
    where demo_hash=p_hash returning id
  ) select exists(select 1 from stopped);
$$;

create function public.yotion_save_outreach_question(p_hash text,p_email text,p_message text)
returns boolean language sql security definer set search_path='' as $$
  with saved as (
    insert into yotion.outreach_questions(outreach_id,email,message)
    select o.id,p_email,p_message from yotion.outreach o join yotion.websites w on w.id=o.website_id
    where o.demo_hash=p_hash and w.status='draft'
      and length(p_email) between 3 and 254 and length(p_message) between 1 and 2000
    returning id
  ) select exists(select 1 from saved);
$$;

create function public.yotion_create_outreach_checkout(p_hash text,p_plan text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prospect yotion.outreach%rowtype; intent uuid;
begin
  select * into prospect from yotion.outreach where demo_hash=p_hash for update;
  if not found then return null; end if;
  if not exists(select 1 from yotion.websites where id=prospect.website_id and status='draft')
    or exists(select 1 from yotion.paid_orders where website_id=prospect.website_id) then return null; end if;
  select id into intent from yotion.outreach_checkout_intents
  where outreach_id=prospect.id and plan=p_plan and stripe_session_id is null
    and created_at>now()-interval '23 hours' order by created_at desc limit 1;
  if intent is not null then return intent; end if;
  insert into yotion.outreach_checkout_intents(outreach_id,plan)
  values(prospect.id,p_plan) returning id into intent;
  return intent;
end;
$$;

create function public.yotion_record_outreach_checkout(
  p_intent_id uuid,p_session_id text,p_subscription_id text,p_email text,p_plan text,p_amount integer,p_paid_at timestamptz
) returns uuid language plpgsql security definer set search_path='' as $$
declare intent yotion.outreach_checkout_intents%rowtype; prospect yotion.outreach%rowtype; ref uuid;
begin
  select * into intent from yotion.outreach_checkout_intents where id=p_intent_id for update;
  if not found or intent.plan is distinct from p_plan or left(p_session_id,8)<>'cs_live_'
    or p_amount is distinct from (case p_plan when 'essential' then 19900 when 'managed' then 3999 else -1 end)
    then raise exception 'Outreach checkout does not match its intent'; end if;
  select * into prospect from yotion.outreach where id=intent.outreach_id for update;
  if intent.stripe_session_id is not null then
    select order_reference into ref from yotion.paid_orders where stripe_session_id=p_session_id
      and stripe_session_id=intent.stripe_session_id and stripe_subscription_id=p_subscription_id
      and website_id=prospect.website_id and plan=p_plan and amount_paid=p_amount;
    if ref is not null then return ref; end if;
    raise exception 'Outreach checkout already used';
  end if;
  if p_paid_at is null or p_paid_at<date_trunc('second',intent.created_at)
    or p_paid_at>intent.created_at+interval '24 hours' then raise exception 'Outreach checkout expired'; end if;
  if not exists(select 1 from yotion.websites where id=prospect.website_id and status='draft')
    or exists(select 1 from yotion.paid_orders where website_id=prospect.website_id or stripe_subscription_id=p_subscription_id)
    then raise exception 'Outreach demo already associated or unavailable'; end if;
  insert into yotion.paid_orders(stripe_session_id,stripe_subscription_id,customer_email,plan,amount_paid,website_id)
    values(p_session_id,p_subscription_id,p_email,p_plan,p_amount,prospect.website_id) returning order_reference into ref;
  update yotion.outreach_checkout_intents set stripe_session_id=p_session_id where id=intent.id;
  return ref;
end;
$$;

create or replace function public.yotion_admin_claim_outreach_invitation(p_id uuid,p_payload jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare recipient text := lower(btrim(p_payload->'to'->>0));
begin
  if recipient is null or recipient='' then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended('yotion-outreach-recipient:'||recipient,0));
  if exists(select 1 from yotion.outreach
    where opted_out_at is not null and lower(btrim(invitation_payload->'to'->>0))=recipient) then return false; end if;
  update yotion.outreach set invitation_payload=p_payload,invitation_started_at=coalesce(invitation_started_at,now())
  where id=p_id and opted_out_at is null and invitation_sent_at is null
    and (invitation_payload is null or (invitation_payload=p_payload and invitation_started_at>now()-interval '23 hours'));
  return found;
end;
$$;

create function public.yotion_admin_outreach_activity(p_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('opted_out',o.opted_out_at is not null,'order_reference',p.order_reference,'questions',
    coalesce((select jsonb_agg(jsonb_build_object('email',q.email,'message',q.message,'created_at',q.created_at)
      order by q.created_at desc) from yotion.outreach_questions q where q.outreach_id=o.id),'[]'::jsonb))
  from yotion.outreach o left join yotion.paid_orders p on p.website_id=o.website_id where o.id=p_id;
$$;

revoke execute on function public.yotion_get_outreach_offer(text),public.yotion_outreach_opt_out(text),
  public.yotion_save_outreach_question(text,text,text),public.yotion_create_outreach_checkout(text,text),
  public.yotion_record_outreach_checkout(uuid,text,text,text,text,integer,timestamptz),
  public.yotion_admin_outreach_activity(uuid) from public,anon,authenticated;
grant execute on function public.yotion_get_outreach_offer(text),public.yotion_outreach_opt_out(text),
  public.yotion_save_outreach_question(text,text,text),public.yotion_create_outreach_checkout(text,text),
  public.yotion_record_outreach_checkout(uuid,text,text,text,text,integer,timestamptz),
  public.yotion_admin_outreach_activity(uuid) to service_role;

create or replace function public.yotion_admin_get_outreach(p_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'brief',o.brief,'token',o.demo_token,'config',w.config,
    'invitation_email',o.invitation_payload->'to'->>0,'invitation_sent_at',o.invitation_sent_at,
    'invitation_payload',case when o.invitation_sent_at is null then o.invitation_payload end,
    'first_visited_at',o.first_visited_at,'last_visited_at',o.last_visited_at
  ) from yotion.outreach o join yotion.websites w on w.id=o.website_id where o.id=p_id;
$$;

create function public.yotion_admin_outreach_offer_queue()
returns table (id uuid, school_name text, status text)
language sql stable security definer set search_path='' as $$
  select o.id,w.school_name,case
    when o.opted_out_at is not null then 'Do not contact'
    when exists(select 1 from yotion.paid_orders where website_id=o.website_id) then 'Purchased'
    when exists(select 1 from yotion.outreach_questions where outreach_id=o.id) then 'Question received'
    when o.invitation_sent_at is not null then 'Invitation sent'
    else 'Demo ready' end
  from yotion.outreach o join yotion.websites w on w.id=o.website_id order by o.created_at desc;
$$;
revoke execute on function public.yotion_admin_outreach_offer_queue() from public,anon,authenticated;
grant execute on function public.yotion_admin_outreach_offer_queue() to service_role;

create or replace function public.yotion_admin_save_outreach(
  p_id uuid, p_brief jsonb, p_config jsonb, p_token text, p_edit boolean
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  target_website uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('yotion-outreach:' || p_id::text, 0));
  select website_id into target_website from yotion.outreach where id = p_id for update;
  if p_edit then
    if exists(select 1 from yotion.paid_orders where website_id=target_website) then return null; end if;
    update yotion.websites
    set school_name = p_brief->>'school', theme = p_brief->>'colour',
        config = p_config, updated_at = now()
    where id = target_website and status = 'draft';
    if not found then return null; end if;
    update yotion.outreach set brief = p_brief where id = p_id;
  elsif target_website is null then
    insert into yotion.websites (slug, school_name, theme, contact_email, status, config)
    values ('outreach-' || p_id::text, p_brief->>'school', p_brief->>'colour', '', 'draft', p_config)
    returning id into target_website;
    insert into yotion.outreach (id, website_id, brief, demo_token, demo_hash)
    values (p_id, target_website, p_brief, p_token, encode(sha256(convert_to(p_token, 'UTF8')), 'hex'));
  end if;
  return target_website;
end;
$$;
