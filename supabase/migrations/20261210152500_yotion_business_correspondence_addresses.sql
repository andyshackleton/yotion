create table yotion.business_correspondence_addresses (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references yotion.outreach_prospects(id) on delete cascade,
 raw_address text not null check(length(trim(raw_address)) between 1 and 1000),
 address_line_1 text,
 address_line_2 text,
 town text,
 county text,
 postcode text,
 country_code text not null default 'GB' check(country_code='GB'),
 source_url text check(source_url is null or (length(source_url)<=1000 and source_url ~ '^https?://')),
 suitability text not null default 'unreviewed' check(suitability in ('unreviewed','appropriate','inappropriate')),
 delivery_status text not null default 'unverified' check(delivery_status in ('unverified','verified','failed')),
 suitability_reviewed_at timestamptz,
 delivery_verified_at timestamptz,
 first_recorded_at timestamptz not null default now(),
 unique(business_id,raw_address),
 check(suitability='unreviewed' or suitability_reviewed_at is not null),
 check(suitability<>'appropriate' or source_url is not null),
 check(delivery_status<>'verified' or (delivery_verified_at is not null and nullif(trim(address_line_1),'') is not null and nullif(trim(postcode),'') is not null))
);
alter table yotion.business_correspondence_addresses enable row level security;
revoke all on yotion.business_correspondence_addresses from public,anon,authenticated;
grant select,insert,update on yotion.business_correspondence_addresses to service_role;
create function yotion.capture_business_address() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if length(trim(new.details->>'businessAddress')) between 1 and 1000 then
 insert into yotion.business_correspondence_addresses(business_id,raw_address,source_url)
 values(new.id,trim(new.details->>'businessAddress'),case when new.details->>'addressSource' ~ '^https?://' and length(new.details->>'addressSource')<=1000 then new.details->>'addressSource' end)
 on conflict(business_id,raw_address) do nothing;
 end if;
 return new;
end;
$$;
revoke all on function yotion.capture_business_address() from public,anon,authenticated;
grant execute on function yotion.capture_business_address() to service_role;
create trigger capture_business_address after insert or update of details on yotion.outreach_prospects for each row execute function yotion.capture_business_address();
insert into yotion.business_correspondence_addresses(business_id,raw_address,source_url)
select id,trim(details->>'businessAddress'),case when details->>'addressSource' ~ '^https?://' and length(details->>'addressSource')<=1000 then details->>'addressSource' end from yotion.outreach_prospects
where length(trim(details->>'businessAddress')) between 1 and 1000 on conflict do nothing;
