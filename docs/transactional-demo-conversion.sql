create function public.yotion_record_demo_conversion(p_intent_id uuid,p_session_id text,p_subscription_id text,p_email text,p_plan text,p_amount integer,p_live_mode boolean,p_paid_at timestamptz) returns uuid language plpgsql security definer set search_path='' as $$
declare i yotion.demo_conversion_intents%rowtype; ref uuid;
begin
 select * into i from yotion.demo_conversion_intents where id=p_intent_id for update;
 if not found then raise exception 'Unknown conversion intent'; end if;
 if i.plan is distinct from p_plan or i.live_mode is distinct from p_live_mode then raise exception 'Conversion plan or mode mismatch'; end if;
 if p_amount is distinct from (case p_plan when 'essential' then 19900 when 'managed' then 3999 else -1 end) then raise exception 'Conversion amount mismatch'; end if;
 if i.consumed_at is not null then
  if i.stripe_session_id=p_session_id and exists(select 1 from yotion.paid_orders where stripe_session_id=p_session_id and stripe_subscription_id=p_subscription_id and website_id=i.website_id and plan=p_plan and amount_paid=p_amount) then return i.order_reference; end if;
  raise exception 'Conversion already consumed';
 end if;
 if p_paid_at is null or p_paid_at<i.created_at or p_paid_at>i.expires_at then raise exception 'Conversion payment outside validity'; end if;
 perform 1 from yotion.demo_requests where id=i.request_id and status in ('ready','sent','approved') for update;
 if not found then raise exception 'Demonstration not eligible'; end if;
 perform 1 from yotion.websites where id=i.website_id and request_id=i.request_id and status='published' for update;
 if not found then raise exception 'Demonstration website unavailable'; end if;
 if exists(select 1 from yotion.paid_orders where website_id=i.website_id or stripe_subscription_id=p_subscription_id) then raise exception 'Conflicting paid order'; end if;
 insert into yotion.paid_orders(stripe_session_id,stripe_subscription_id,customer_email,plan,amount_paid,website_id) values(p_session_id,p_subscription_id,p_email,p_plan,p_amount,i.website_id) returning order_reference into ref;
 update yotion.demo_conversion_intents set consumed_at=now(),stripe_session_id=p_session_id,order_reference=ref where id=i.id;
 update yotion.demo_requests set status='converted' where id=i.request_id;
 return ref;
end; $$;
revoke all on function public.yotion_record_demo_conversion(uuid,text,text,text,text,integer,boolean,timestamptz) from public,anon,authenticated;
grant execute on function public.yotion_record_demo_conversion(uuid,text,text,text,text,integer,boolean,timestamptz) to service_role;