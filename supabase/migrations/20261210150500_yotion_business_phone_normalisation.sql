create function yotion.normalise_business_phone(raw text) returns text language sql immutable strict security invoker set search_path = '' as $$
 select case when digits ~ '^0[1-9][0-9]{9}$' then '44'||substr(digits,2)
 when digits ~ '^0044[1-9][0-9]{9}$' then substr(digits,3)
 when digits ~ '^44[1-9][0-9]{9}$' then digits
 else null end from (select regexp_replace(raw,'[^0-9]','','g') as digits) s
 where raw ~ '^[+0-9 ()-]+$'
$$;
revoke all on function yotion.normalise_business_phone(text) from public, anon, authenticated;
grant execute on function yotion.normalise_business_phone(text) to service_role;
create or replace view yotion.business_duplicate_candidates with (security_invoker=true) as
select a.id as business_id, b.id as possible_duplicate_id,
 array_remove(array[
 case when nullif(lower(trim(a.details->>'website')),'') = nullif(lower(trim(b.details->>'website')),'') then 'website' end,
 case when nullif(lower(trim(a.details->>'profile')),'') = nullif(lower(trim(b.details->>'profile')),'') then 'profile' end,
 case when yotion.normalise_business_phone(a.details->>'phone') = yotion.normalise_business_phone(b.details->>'phone') then 'phone' end,
 case when nullif(lower(trim(a.details->>'email')),'') = nullif(lower(trim(b.details->>'email')),'') then 'email' end
 ],null) as matching_signals
from yotion.outreach_prospects a join yotion.outreach_prospects b on a.id < b.id
where (nullif(lower(trim(a.details->>'website')),'') = nullif(lower(trim(b.details->>'website')),'')
 or nullif(lower(trim(a.details->>'profile')),'') = nullif(lower(trim(b.details->>'profile')),'')
 or (yotion.normalise_business_phone(a.details->>'phone') = yotion.normalise_business_phone(b.details->>'phone'))
 or nullif(lower(trim(a.details->>'email')),'') = nullif(lower(trim(b.details->>'email')),''));
revoke all on yotion.business_duplicate_candidates from public, anon, authenticated;
grant select on yotion.business_duplicate_candidates to service_role;
