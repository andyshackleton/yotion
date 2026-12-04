alter table yotion.demo_requests add column if not exists preparation_facts jsonb;
alter table yotion.demo_requests add constraint demo_preparation_facts_object check (preparation_facts is null or (jsonb_typeof(preparation_facts)='object' and preparation_facts->>'version'='1'));
create function public.yotion_create_structured_demo_request(p_name text,p_school text,p_email text,p_postcode text,p_website text,p_notes text,p_token_hash text,p_brand_colour text,p_demo_access_hash text,p_facts jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if p_facts is null or jsonb_typeof(p_facts)<>'object' or p_facts->>'version' is distinct from '1' then raise exception 'Invalid preparation facts'; end if;
 v_id:=public.yotion_create_request_with_demo(p_name,p_school,p_email,p_postcode,p_website,p_notes,p_token_hash,p_brand_colour,p_demo_access_hash);
 update yotion.demo_requests set preparation_facts=p_facts where id=v_id;
 return v_id;
end $$;
revoke all on function public.yotion_create_structured_demo_request(text,text,text,text,text,text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.yotion_create_structured_demo_request(text,text,text,text,text,text,text,text,text,jsonb) to service_role;