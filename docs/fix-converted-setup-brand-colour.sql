create function public.yotion_demo_colour_to_customer_fact(p_colour text) returns jsonb language sql immutable set search_path='' as $$ select case p_colour when 'green' then jsonb_build_object('name','Forest green','hex','#175e4c') when 'navy' then jsonb_build_object('name','Navy blue','hex','#1e3a5f') when 'blue' then jsonb_build_object('name','Royal blue','hex','#315ac9') when 'purple' then jsonb_build_object('name','Purple','hex','#7952a3') when 'charcoal' then jsonb_build_object('name','Charcoal','hex','#343a40') when 'red' then jsonb_build_object('name','Red','hex','#c43838') when 'orange' then jsonb_build_object('name','Orange','hex','#e67e22') when 'pink' then jsonb_build_object('name','Pink','hex','#d96b9b') when 'emerald' then jsonb_build_object('name','Emerald','hex','#187043') when 'amber' then jsonb_build_object('name','Amber / gold','hex','#926000') when 'burgundy' then jsonb_build_object('name','Burgundy','hex','#842b4a') else null end $$;
revoke all on function public.yotion_demo_colour_to_customer_fact(text) from public,anon,authenticated;
grant execute on function public.yotion_demo_colour_to_customer_fact(text) to service_role;
create or replace function public.yotion_start_order_setup(p_session text) returns uuid language plpgsql security definer set search_path='' as $$
declare d yotion.demo_requests%rowtype; f jsonb; seed jsonb;
begin
 select r.* into d from yotion.demo_conversion_intents i join yotion.demo_requests r on r.id=i.request_id where i.stripe_session_id=p_session and i.consumed_at is not null;
 if found then
 f:=d.preparation_facts;
 seed:=jsonb_build_object('school',left(d.school,140));
 if f->>'version'='1' then
 seed:=seed||jsonb_build_object('instructor_name',coalesce(f->>'instructorName',''),'transmission',case f->>'transmission' when 'manual' then 'Manual' when 'automatic' then 'Automatic' when 'both' then 'Both' else '' end,'manual_hourly_price',coalesce(f->>'manualHourlyPrice',''),'automatic_hourly_price',coalesce(f->>'automaticHourlyPrice',''),'areas',left(coalesce((select string_agg(a,', ') from jsonb_array_elements_text(case when jsonb_typeof(f->'teachingAreas')='array' then f->'teachingAreas' else '[]'::jsonb end) a),''),250),'lessons',coalesce(f->>'pricingNotes',''),'customerFacts',jsonb_build_object('location',coalesce(f->>'locality',''),'businessPostcode',coalesce(d.postcode,''),'workingHours',null,'learnerReviews','[]'::jsonb,'reviewsPermission',false,'brandColour',public.yotion_demo_colour_to_customer_fact(f->>'brandColour')));
 end if;
 insert into yotion.order_setup(stripe_session_id,details) values(p_session,seed) on conflict(stripe_session_id) do nothing;
 else
 insert into yotion.order_setup(stripe_session_id) select stripe_session_id from yotion.paid_orders where stripe_session_id=p_session on conflict(stripe_session_id) do nothing;
 end if;
 return (select access_token from yotion.order_setup where stripe_session_id=p_session);
end; $$;
update yotion.order_setup s set details=jsonb_set(s.details,'{customerFacts,brandColour}',public.yotion_demo_colour_to_customer_fact(s.details#>>'{customerFacts,brandColour}')) where s.submitted_at is null and jsonb_typeof(s.details#>'{customerFacts,brandColour}')='string' and public.yotion_demo_colour_to_customer_fact(s.details#>>'{customerFacts,brandColour}') is not null and exists(select 1 from yotion.demo_conversion_intents i where i.stripe_session_id=s.stripe_session_id and i.consumed_at is not null);