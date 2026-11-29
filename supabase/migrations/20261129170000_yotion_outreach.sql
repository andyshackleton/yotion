begin;
create table yotion.outreach_search_runs (
  id uuid primary key default gen_random_uuid(),
  area text not null,
  requested_limit integer not null check (requested_limit between 1 and 50),
  query text not null,
  status text not null default 'running' check (status in ('running','complete','failed')),
  added integer not null default 0,
  duplicates integer not null default 0,
  created_at timestamptz not null default now()
);
create index on yotion.outreach_search_runs (area, created_at desc);

create table yotion.outreach_prospects (
  id uuid primary key default gen_random_uuid(),
  identity_key text not null unique,
  details jsonb not null,
  decision text not null default 'review' check (decision in ('review','email','post','skip')),
  created_at timestamptz not null default now()
);

create index on yotion.outreach_prospects (lower(details->>'email')) where (details->>'email') <> '';
create index on yotion.outreach_prospects ((details#>>'{company,company_number}'));

create table yotion.outreach_prospect_sources (
  prospect_id uuid not null references yotion.outreach_prospects(id),
  run_id uuid not null references yotion.outreach_search_runs(id),
  url text not null,
  observation jsonb not null,
  primary key (prospect_id, run_id, url)
);

alter table yotion.outreach_search_runs enable row level security;
alter table yotion.outreach_prospects enable row level security;
alter table yotion.outreach_prospect_sources enable row level security;
revoke all on yotion.outreach_search_runs, yotion.outreach_prospects, yotion.outreach_prospect_sources from public, anon, authenticated;

create function public.yotion_outreach_queue(p_area text default null, p_page integer default 0)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'runs', coalesce((select jsonb_agg(to_jsonb(r) || case
      when r.status = 'running' and r.created_at < now() - interval '5 minutes'
      then '{"status":"failed"}'::jsonb else '{}'::jsonb end order by r.created_at desc)
      from (select * from yotion.outreach_search_runs
        where p_area is null or lower(area) = lower(p_area)
        order by created_at desc limit 30) r), '[]'),
    'prospects', case when p_area is not null then '[]'::jsonb else coalesce((
      select jsonb_agg(to_jsonb(p) || jsonb_build_object('sources', (
        select jsonb_agg(to_jsonb(s) - 'prospect_id')
        from yotion.outreach_prospect_sources s where s.prospect_id = p.id
      ), 'possible_matches', (
        select jsonb_agg(other.details->>'name') from (
          select match.details from yotion.outreach_prospects match
          where match.id <> p.id and (
            (match.details->>'email' <> '' and lower(match.details->>'email') = lower(p.details->>'email'))
            or match.details#>>'{company,company_number}' = p.details#>>'{company,company_number}'
          ) limit 5
        ) other
      )) order by p.created_at desc, p.id)
      from (select * from yotion.outreach_prospects order by created_at desc, id
        limit 51 offset (greatest(p_page, 0)::bigint * 50)) p
    ), '[]') end);
$$;

create function public.yotion_outreach_start(p_area text, p_limit integer, p_query text)
returns uuid language sql security definer set search_path = '' as $$
  insert into yotion.outreach_search_runs(area, requested_limit, query)
  values(p_area, p_limit, p_query) returning id;
$$;

create function public.yotion_outreach_finish(p_run uuid, p_candidates jsonb, p_failed boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  run yotion.outreach_search_runs%rowtype;
  candidate jsonb;
  prospect uuid;
  added_count integer := 0;
  duplicate_count integer := 0;
begin
  select * into run from yotion.outreach_search_runs where id = p_run for update;
  if not found or run.status <> 'running' then return; end if;
  if not p_failed then
    perform pg_advisory_xact_lock(hashtext('yotion.outreach_finish')::bigint);
    for candidate in select value from jsonb_array_elements(p_candidates) loop
      select id into prospect from yotion.outreach_prospects
      where identity_key = candidate->>'identity_key';
      if prospect is null and added_count < run.requested_limit then
        insert into yotion.outreach_prospects(identity_key, details)
        values(candidate->>'identity_key', candidate - 'identity_key')
        on conflict (identity_key) do nothing returning id into prospect;
        if prospect is not null then
          added_count := added_count + 1;
        else
          select id into prospect from yotion.outreach_prospects
          where identity_key = candidate->>'identity_key';
          duplicate_count := duplicate_count + 1;
        end if;
      elsif prospect is not null then
        duplicate_count := duplicate_count + 1;
      end if;
      if prospect is not null then
        insert into yotion.outreach_prospect_sources(prospect_id, run_id, url, observation)
        select prospect, p_run, source, candidate - 'identity_key'
        from jsonb_array_elements_text(candidate->'sources') source
        on conflict do nothing;
      end if;
    end loop;
  end if;
  update yotion.outreach_search_runs set status = case when p_failed then 'failed' else 'complete' end,
    added = added_count, duplicates = duplicate_count where id = p_run;
end;
$$;

create function public.yotion_outreach_decide(p_id uuid, p_decision text)
returns void language sql security definer set search_path = '' as $$
  update yotion.outreach_prospects set decision = p_decision where id = p_id;
$$;

revoke all on function public.yotion_outreach_queue(text, integer),
  public.yotion_outreach_start(text, integer, text), public.yotion_outreach_finish(uuid, jsonb, boolean),
  public.yotion_outreach_decide(uuid, text) from public, anon, authenticated;
grant execute on function public.yotion_outreach_queue(text, integer),
  public.yotion_outreach_start(text, integer, text), public.yotion_outreach_finish(uuid, jsonb, boolean),
  public.yotion_outreach_decide(uuid, text) to service_role;
commit;
