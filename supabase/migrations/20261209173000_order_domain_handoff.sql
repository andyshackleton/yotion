begin;

create table yotion.order_domain_handoffs (
    access_token uuid primary key references yotion.order_setup(access_token) on delete cascade,
    hostname text not null check (char_length(hostname) between 4 and 249),
    dns_provider text not null check (char_length(dns_provider) between 1 and 120),
    invited_at timestamptz
);
alter table yotion.order_domain_handoffs enable row level security;
revoke all on yotion.order_domain_handoffs from public, anon, authenticated;
grant select, insert, update on yotion.order_domain_handoffs to service_role;

create function public.yotion_order_domain_handoffs(p_token uuid, p_references uuid[])
returns table(order_reference uuid, website_id uuid, review_hostname text, live_hostname text,
    hostname text, dns_provider text, invited_at timestamptz)
language sql stable set search_path = ''
as $$
    select o.order_reference, w.id, review.hostname, live.hostname, h.hostname, h.dns_provider, h.invited_at
    from yotion.paid_orders o
    join yotion.order_setup s using (stripe_session_id)
    join yotion.websites w on w.id = o.website_id and w.status = 'published'
    left join yotion.order_domain_handoffs h on h.access_token = s.access_token
    left join lateral (
        select d.hostname from yotion.website_domains d
        where d.website_id = w.id and d.domain_type = 'yotion_subdomain' and d.verification_status = 'verified'
        order by d.is_primary desc, d.hostname limit 1
    ) review on true
    left join lateral (
        select d.hostname from yotion.website_domains d
        where d.website_id = w.id and d.domain_type = 'custom' and d.is_primary and d.verification_status = 'verified'
          and exists (
              select 1 from yotion.website_domains alternate
              where alternate.website_id = w.id and alternate.domain_type = 'custom'
                and alternate.verification_status = 'verified'
                and alternate.hostname = case when left(d.hostname, 4) = 'www.'
                    then substr(d.hostname, 5) else 'www.' || d.hostname end
          )
        limit 1
    ) live on true
    where s.submitted_at is not null and left(o.stripe_session_id, 8) = 'cs_live_'
      and (review.hostname is not null or live.hostname is not null)
      and ((p_token is not null and s.access_token = p_token)
        or (p_token is null and o.order_reference = any(p_references)));
$$;

create function public.yotion_save_order_domain_handoff(
    p_token uuid, p_hostname text, p_dns_provider text, p_invited boolean
)
returns boolean
language plpgsql set search_path = ''
as $$
begin
    insert into yotion.order_domain_handoffs as h (access_token, hostname, dns_provider, invited_at)
    select p_token, p_hostname, p_dns_provider, case when p_invited then now() end
    from public.yotion_order_domain_handoffs(p_token, null) d
    where d.review_hostname is not null and d.live_hostname is null
    on conflict (access_token) do update set
        hostname = excluded.hostname,
        dns_provider = excluded.dns_provider,
        invited_at = case
            when h.hostname = excluded.hostname and h.dns_provider = excluded.dns_provider
                then coalesce(h.invited_at, excluded.invited_at)
            else excluded.invited_at
        end;
    return found;
end;
$$;

create function public.yotion_activate_custom_domain(p_website_id uuid, p_hostname text)
returns boolean
language plpgsql set search_path = ''
as $$
declare
    alternate text := case when left(p_hostname, 4) = 'www.'
        then substr(p_hostname, 5) else 'www.' || p_hostname end;
begin
    perform 1 from yotion.websites where id = p_website_id and status = 'published' for update;
    if not found then return false; end if;

    if (select count(*) from yotion.website_domains
        where website_id = p_website_id and domain_type = 'custom'
          and verification_status = 'verified' and hostname in (p_hostname, alternate)) <> 2
    then return false; end if;

    update yotion.website_domains set is_primary = false, updated_at = now()
    where website_id = p_website_id and is_primary and hostname <> p_hostname;
    update yotion.website_domains set is_primary = true, updated_at = now()
    where website_id = p_website_id and hostname = p_hostname and not is_primary;
    return true;
end;
$$;

revoke all on function public.yotion_order_domain_handoffs(uuid, uuid[]),
    public.yotion_save_order_domain_handoff(uuid, text, text, boolean),
    public.yotion_activate_custom_domain(uuid, text) from public, anon, authenticated;
grant execute on function public.yotion_order_domain_handoffs(uuid, uuid[]),
    public.yotion_save_order_domain_handoff(uuid, text, text, boolean),
    public.yotion_activate_custom_domain(uuid, text) to service_role;
commit;
