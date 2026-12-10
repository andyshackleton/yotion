create or replace function yotion.capture_business_profiles() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 insert into yotion.business_digital_profiles(business_id,url,kind)
 select new.id,v.url,yotion.business_profile_kind(v.url,bool_or(v.is_website))
 from (select new.details->>'website' as url,true as is_website union all select new.details->>'profile',false union all select value,false from jsonb_array_elements_text(case when jsonb_typeof(new.details->'profiles')='array' then new.details->'profiles' else '[]'::jsonb end)) v
 where length(v.url) between 1 and 1000 and v.url ~ '^https?://' group by v.url
 on conflict(business_id,url) do nothing;
 return new;
end;
$$;
