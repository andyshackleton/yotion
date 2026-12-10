create view yotion.business_duplicate_candidates with (security_invoker=true) as
select a.id as business_id, b.id as possible_duplicate_id,
 array_remove(array[
 case when nullif(lower(trim(a.details->>'website')),'') = nullif(lower(trim(b.details->>'website')),'') then 'website' end,
 case when nullif(lower(trim(a.details->>'profile')),'') = nullif(lower(trim(b.details->>'profile')),'') then 'profile' end,
 case when length(regexp_replace(coalesce(a.details->>'phone',''),'[^0-9]','','g')) >= 10 and regexp_replace(a.details->>'phone','[^0-9]','','g') = regexp_replace(b.details->>'phone','[^0-9]','','g') then 'phone' end,
 case when nullif(lower(trim(a.details->>'email')),'') = nullif(lower(trim(b.details->>'email')),'') then 'email' end
 ],null) as matching_signals
from yotion.outreach_prospects a join yotion.outreach_prospects b on a.id < b.id
where (nullif(lower(trim(a.details->>'website')),'') = nullif(lower(trim(b.details->>'website')),'')
 or nullif(lower(trim(a.details->>'profile')),'') = nullif(lower(trim(b.details->>'profile')),'')
 or (length(regexp_replace(coalesce(a.details->>'phone',''),'[^0-9]','','g')) >= 10 and regexp_replace(a.details->>'phone','[^0-9]','','g') = regexp_replace(b.details->>'phone','[^0-9]','','g'))
 or nullif(lower(trim(a.details->>'email')),'') = nullif(lower(trim(b.details->>'email')),''));
revoke all on yotion.business_duplicate_candidates from public, anon, authenticated;
grant select on yotion.business_duplicate_candidates to service_role;
