create table yotion.business_source_evidence (
 business_id uuid not null references yotion.outreach_prospects(id) on delete cascade,
 source_url text not null check (length(source_url) between 1 and 1000 and source_url ~ '^https?://'),
 first_recorded_at timestamptz not null default now(),
 last_recorded_at timestamptz not null default now(),
 primary key (business_id, source_url)
);
alter table yotion.business_source_evidence enable row level security;
revoke all on yotion.business_source_evidence from public, anon, authenticated;
grant select, insert, update on yotion.business_source_evidence to service_role;
create function yotion.capture_business_sources() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 insert into yotion.business_source_evidence(business_id,source_url)
 select new.id, s.url from (select distinct value as url from jsonb_array_elements_text(case when jsonb_typeof(new.details->'sources')='array' then new.details->'sources' else '[]'::jsonb end)) s
 where length(s.url) between 1 and 1000 and s.url ~ '^https?://'
 on conflict (business_id,source_url) do nothing;
 return new;
end;
$$;
revoke all on function yotion.capture_business_sources() from public, anon, authenticated;
grant execute on function yotion.capture_business_sources() to service_role;
create trigger capture_business_sources after insert or update of details on yotion.outreach_prospects for each row execute function yotion.capture_business_sources();
insert into yotion.business_source_evidence(business_id,source_url)
select distinct p.id,s.url from yotion.outreach_prospects p cross join lateral jsonb_array_elements_text(case when jsonb_typeof(p.details->'sources')='array' then p.details->'sources' else '[]'::jsonb end) s(url)
where length(s.url) between 1 and 1000 and s.url ~ '^https?://' on conflict do nothing;
