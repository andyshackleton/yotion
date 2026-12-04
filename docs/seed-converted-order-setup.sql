create or replace function public.yotion_start_order_setup(p_session text) returns uuid language plpgsql security definer set search_path='' as $$
declare d yotion.demo_requests%rowtype; f jsonb; seed jsonb;
begin
 select r.* into d from yotion.demo_conversion_intents i join yotion.demo_requests r on r.id=i.request_id where i.stripe_session_id=p_session and i.consumed_at is not null;
 if found then
 f:=d.preparation_facts;
 seed:=jsonb_build_object('school',left(d.school,140));
 if f->>'version'='1' then
 seed:=seed||jsonb_build_object('instructor_name',coalesce(f->>'instructorName',''),'transmission',case f->>'transmission' when 'manual' then 'Manual' when 'automatic' then 'Automatic' when 'both' then 'Both' else '' end,'manual_hourly_price',coalesce(f->>'manualHourlyPrice',''),'automatic_hourly_price',coalesce(f->>'automaticHourlyPrice',''),'areas',left(coalesce((select string_agg(a,', ') from jsonb_array_elements_text(case when jsonb_typeof(f->'teachingAreas')='array' then f->'teachingAreas' else '[]'::jsonb end) a),''),250),'lessons',coalesce(f->>'pricingNotes',''),'customerFacts',jsonb_build_object('location',coalesce(f->>'locality',''),'businessPostcode',coalesce(d.postcode,''),'workingHours',null,'learnerReviews','[]'::jsonb,'reviewsPermission',false,'brandColour',case when f->>'brandColour' in ('green','blue','purple','charcoal','emerald','red','orange','amber','pink','burgundy','navy') then f->>'brandColour' else null end));
 end if;
 insert into yotion.order_setup(stripe_session_id,details) values(p_session,seed) on conflict(stripe_session_id) do nothing;
 else
 insert into yotion.order_setup(stripe_session_id) select stripe_session_id from yotion.paid_orders where stripe_session_id=p_session on conflict(stripe_session_id) do nothing;
 end if;
 return (select access_token from yotion.order_setup where stripe_session_id=p_session);
end; $$;