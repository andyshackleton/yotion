create function public.yotion_admin_enrich_business(p_id uuid,p_details jsonb) returns boolean language plpgsql security invoker set search_path='' as $$
declare existing yotion.outreach_prospects%rowtype;
begin
 if jsonb_typeof(p_details) is distinct from 'object' then return false; end if;
 select * into existing from yotion.outreach_prospects where id=p_id for update;
 if not found then return false; end if;
 if regexp_replace(lower(p_details->>'school'),'[^[:alnum:]]','','g') is distinct from existing.school_key or regexp_replace(lower(p_details->>'locality'),'[^[:alnum:]]','','g') is distinct from existing.locality_key then return false; end if;
 if existing.company_number is not null and p_details->>'verifiedCompanyNumber' is not null and existing.company_number <> p_details->>'verifiedCompanyNumber' then return false; end if;
 update yotion.outreach_prospects set details=details || jsonb_strip_nulls(p_details - 'school' - 'locality' - 'companyNumber' - 'companyName' - 'companySource' - 'verifiedCompanyNumber' - case when details->>'websiteStatus'='has-website' or p_details->>'websiteStatus'='unknown' then 'websiteStatus' else '' end),last_found_at=now() where id=p_id;
 return true;
end;
$$;
revoke all on function public.yotion_admin_enrich_business(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.yotion_admin_enrich_business(uuid,jsonb) to service_role;
