create table yotion.outreach (
  id uuid primary key,
  website_id uuid not null unique references yotion.websites(id) on delete restrict,
  brief jsonb not null,
  demo_token text not null unique,
  demo_hash text not null unique,
  created_at timestamptz not null default now()
);

alter table yotion.outreach enable row level security;
revoke all on table yotion.outreach from public, anon, authenticated;

create function public.yotion_admin_save_outreach(
  p_id uuid, p_brief jsonb, p_config jsonb, p_token text, p_edit boolean
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  target_website uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('yotion-outreach:' || p_id::text, 0));
  select website_id into target_website from yotion.outreach where id = p_id;
  if p_edit then
    update yotion.websites
    set school_name = p_brief->>'school', theme = p_brief->>'colour',
        config = p_config, updated_at = now()
    where id = target_website and status = 'draft';
    if not found then return null; end if;
    update yotion.outreach set brief = p_brief where id = p_id;
  elsif target_website is null then
    insert into yotion.websites (slug, school_name, theme, contact_email, status, config)
    values ('outreach-' || p_id::text, p_brief->>'school', p_brief->>'colour', '', 'draft', p_config)
    returning id into target_website;
    insert into yotion.outreach (id, website_id, brief, demo_token, demo_hash)
    values (p_id, target_website, p_brief, p_token, encode(sha256(convert_to(p_token, 'UTF8')), 'hex'));
  end if;
  return target_website;
end;
$$;

create function public.yotion_admin_list_outreach()
returns table (id uuid, school_name text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.id, w.school_name, o.created_at
  from yotion.outreach o join yotion.websites w on w.id = o.website_id
  order by o.created_at desc;
$$;

create function public.yotion_admin_get_outreach(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('brief', o.brief, 'token', o.demo_token, 'config', w.config)
  from yotion.outreach o join yotion.websites w on w.id = o.website_id
  where o.id = p_id;
$$;

create function public.yotion_get_outreach_demo(p_hash text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select w.config from yotion.outreach o join yotion.websites w on w.id = o.website_id
  where o.demo_hash = p_hash and w.status = 'draft';
$$;

revoke execute on function public.yotion_admin_save_outreach(uuid,jsonb,jsonb,text,boolean),
  public.yotion_admin_list_outreach(), public.yotion_admin_get_outreach(uuid),
  public.yotion_get_outreach_demo(text) from public, anon, authenticated;
grant execute on function public.yotion_admin_save_outreach(uuid,jsonb,jsonb,text,boolean),
  public.yotion_admin_list_outreach(), public.yotion_admin_get_outreach(uuid),
  public.yotion_get_outreach_demo(text) to service_role;
