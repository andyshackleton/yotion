create table yotion.business_contact_channels (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references yotion.outreach_prospects(id) on delete cascade,
 kind text not null check(kind in ('email','telephone','sms','whatsapp','facebook','instagram','tiktok','x','contact-form','other')),
 destination text not null check(length(trim(destination)) between 1 and 1000),
 source_url text check(source_url is null or (length(source_url)<=1000 and source_url ~ '^https?://')),
 first_recorded_at timestamptz not null default now(),
 unique(business_id,kind,destination)
);
alter table yotion.business_contact_channels enable row level security;
revoke all on yotion.business_contact_channels from public,anon,authenticated;
grant select,insert,update on yotion.business_contact_channels to service_role;
create function yotion.capture_business_contacts() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 insert into yotion.business_contact_channels(business_id,kind,destination,source_url)
 select new.id,v.kind,v.destination,case when v.source_url ~ '^https?://' and length(v.source_url)<=1000 then v.source_url end
 from (values ('email',lower(trim(new.details->>'email')),new.details->>'emailSource'),('telephone',yotion.normalise_business_phone(new.details->>'phone'),new.details->>'phoneSource')) v(kind,destination,source_url)
 where length(v.destination) between 1 and 1000
 on conflict(business_id,kind,destination) do update set source_url=coalesce(yotion.business_contact_channels.source_url,excluded.source_url);
 return new;
end;
$$;
revoke all on function yotion.capture_business_contacts() from public,anon,authenticated;
grant execute on function yotion.capture_business_contacts() to service_role;
create trigger capture_business_contacts after insert or update of details on yotion.outreach_prospects for each row execute function yotion.capture_business_contacts();
insert into yotion.business_contact_channels(business_id,kind,destination,source_url)
select p.id,v.kind,v.destination,case when v.source_url ~ '^https?://' and length(v.source_url)<=1000 then v.source_url end
from yotion.outreach_prospects p cross join lateral (values ('email',lower(trim(p.details->>'email')),p.details->>'emailSource'),('telephone',yotion.normalise_business_phone(p.details->>'phone'),p.details->>'phoneSource')) v(kind,destination,source_url)
where length(v.destination) between 1 and 1000 on conflict do nothing;
