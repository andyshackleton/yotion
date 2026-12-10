create table yotion.business_digital_profiles (
 business_id uuid not null references yotion.outreach_prospects(id) on delete cascade,
 url text not null check (length(url) between 1 and 1000 and url ~ '^https?://'),
 kind text not null check (kind in ('website','facebook','instagram','tiktok','x','google-business','directory','other')),
 first_recorded_at timestamptz not null default now(),
 primary key(business_id,url)
);
alter table yotion.business_digital_profiles enable row level security;
revoke all on yotion.business_digital_profiles from public,anon,authenticated;
grant select,insert,update on yotion.business_digital_profiles to service_role;
create function yotion.business_profile_kind(url text, is_website boolean) returns text language sql immutable security invoker set search_path='' as $$
 select case
 when host ~ '(^|\.)facebook\.com$' then 'facebook'
 when host ~ '(^|\.)instagram\.com$' then 'instagram'
 when host ~ '(^|\.)tiktok\.com$' then 'tiktok'
 when host in ('x.com','www.x.com','twitter.com','www.twitter.com') then 'x'
 when host in ('maps.app.goo.gl','g.page','maps.google.com','maps.google.co.uk') or (host in ('google.com','www.google.com','google.co.uk','www.google.co.uk') and url ~ '/maps(/|\?)') then 'google-business'
 when host ~ '(^|\.)(yell\.com|freeindex\.co\.uk|thomsonlocal\.com)$' then 'directory'
 when is_website then 'website' else 'other' end
 from (select lower(substring(url from '^https?://([^/:?#]+)')) as host) s
$$;
revoke all on function yotion.business_profile_kind(text,boolean) from public,anon,authenticated;
grant execute on function yotion.business_profile_kind(text,boolean) to service_role;
create function yotion.capture_business_profiles() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 insert into yotion.business_digital_profiles(business_id,url,kind)
 select new.id,v.url,yotion.business_profile_kind(v.url,bool_or(v.is_website))
 from (values(new.details->>'website',true),(new.details->>'profile',false)) v(url,is_website)
 where length(v.url) between 1 and 1000 and v.url ~ '^https?://' group by v.url
 on conflict(business_id,url) do nothing;
 return new;
end;
$$;
revoke all on function yotion.capture_business_profiles() from public,anon,authenticated;
grant execute on function yotion.capture_business_profiles() to service_role;
create trigger capture_business_profiles after insert or update of details on yotion.outreach_prospects for each row execute function yotion.capture_business_profiles();
insert into yotion.business_digital_profiles(business_id,url,kind)
select p.id,v.url,yotion.business_profile_kind(v.url,bool_or(v.is_website))
from yotion.outreach_prospects p cross join lateral (values(p.details->>'website',true),(p.details->>'profile',false)) v(url,is_website)
where length(v.url) between 1 and 1000 and v.url ~ '^https?://' group by p.id,v.url on conflict do nothing;
