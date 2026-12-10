begin;

create table yotion.outreach_prospects (
  id uuid primary key default gen_random_uuid(),
  school text not null,
  school_key text not null,
  locality text not null,
  locality_key text not null,
  company_number text unique,
  details jsonb not null,
  first_found_at timestamptz not null default now(),
  last_found_at timestamptz not null default now(),
  unique (school_key, locality_key)
);

alter table yotion.outreach_prospects enable row level security;
revoke all on yotion.outreach_prospects from public, anon, authenticated;
grant select, insert, update on yotion.outreach_prospects to service_role;

create function public.yotion_admin_save_prospects(p_rows jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  item jsonb;
  found_id uuid;
  name_key text;
  place_key text;
  registration text;
  saved integer := 0;
begin
  if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Expected a prospect list'; end if;
  if jsonb_array_length(p_rows) > 50 then raise exception 'Too many prospects'; end if;
  perform pg_advisory_xact_lock(hashtextextended('yotion-prospect-directory', 0));
  for item in select value from jsonb_array_elements(p_rows)
  loop
    name_key := regexp_replace(lower(item->>'school'), '[^[:alnum:]]', '', 'g');
    place_key := regexp_replace(lower(item->>'locality'), '[^[:alnum:]]', '', 'g');
    if coalesce(name_key, '') = '' or coalesce(place_key, '') = '' then raise exception 'Missing prospect name or locality'; end if;
    registration := item->>'verifiedCompanyNumber';
    if registration !~ '^(?:[0-9]{8}|[A-Z]{2}[0-9]{6})$' then registration := null; end if;

    select p.id into found_id from yotion.outreach_prospects p
    where (p.school_key = name_key and p.locality_key = place_key)
       or p.company_number = registration
    order by (p.company_number is not null and p.company_number = registration) desc
    limit 1;
    if not found then
      insert into yotion.outreach_prospects (school, school_key, locality, locality_key, company_number, details)
      values (item->>'school', name_key, item->>'locality', place_key, registration, item);
    else
      update yotion.outreach_prospects p
      set company_number = coalesce(p.company_number,
          case when not exists (select 1 from yotion.outreach_prospects other where other.id <> p.id and other.company_number = registration)
            then registration end),
        details = (p.details || jsonb_strip_nulls(item - 'school' - 'locality' - 'sources' - 'verifiedCompanyNumber'
          - case when p.company_number is not null and p.company_number is distinct from registration then 'companyName' else '' end
          - case when p.company_number is not null and p.company_number is distinct from registration then 'companyNumber' else '' end
          - case when p.company_number is not null and p.company_number is distinct from registration then 'companySource' else '' end
          - case when p.details->>'websiteStatus' = 'has-website' or item->>'websiteStatus' = 'unknown' then 'websiteStatus' else '' end))
          || jsonb_build_object('sources', (
            select coalesce(jsonb_agg(s.url order by s.first_seen), '[]'::jsonb)
            from (
              select entry.url, min(entry.position) as first_seen
              from jsonb_array_elements(coalesce(item->'sources', '[]'::jsonb) || coalesce(p.details->'sources', '[]'::jsonb))
                with ordinality as entry(url, position)
              group by entry.url order by min(entry.position) limit 20
            ) s
          )),
        last_found_at = now()
      where p.id = found_id;
    end if;
    saved := saved + 1;
  end loop;
  return saved;
end;
$$;

create function public.yotion_admin_find_saved_prospects(p_query text, p_offset integer, p_id uuid)
returns table (id uuid, school text, locality text, company_number text, details jsonb, last_found_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select p.id, p.school, p.locality, p.company_number, p.details, p.last_found_at
  from yotion.outreach_prospects p
  where (p_id is null or p.id = p_id)
    and (coalesce(p_query, '') = '' or strpos(lower(concat_ws(' ', p.school, p.locality, p.company_number, p.details->>'searchArea')), lower(p_query)) > 0)
  order by p.last_found_at desc, p.school, p.id
  limit 51 offset greatest(p_offset, 0);
$$;

revoke all on function public.yotion_admin_save_prospects(jsonb),
  public.yotion_admin_find_saved_prospects(text,integer,uuid) from public, anon, authenticated;
grant execute on function public.yotion_admin_save_prospects(jsonb),
  public.yotion_admin_find_saved_prospects(text,integer,uuid) to service_role;

commit;
