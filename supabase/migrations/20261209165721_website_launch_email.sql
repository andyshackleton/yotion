begin;

create table yotion.website_launch_emails (
    website_id uuid primary key references yotion.websites(id) on delete cascade,
    customer_email text not null,
    hostname text not null,
    sent_at timestamptz
);

alter table yotion.website_launch_emails enable row level security;
revoke all on yotion.website_launch_emails from public, anon, authenticated;
grant select, insert, update on yotion.website_launch_emails to service_role;

create function public.yotion_publish_with_launch_email(p_website_id uuid, p_expected_config jsonb)
returns boolean
language plpgsql set search_path = ''
as $$
begin
    if not public.yotion_admin_publish_reviewed(p_website_id, p_expected_config) then
        return false;
    end if;

    insert into yotion.website_launch_emails (website_id, customer_email, hostname)
    select p_website_id, o.customer_email, d.hostname
    from yotion.paid_orders o
    join yotion.website_domains d on d.website_id = o.website_id
    where o.website_id = p_website_id
      and left(o.stripe_session_id, 8) = 'cs_live_'
      and o.plan in ('essential', 'managed')
      and o.stripe_subscription_id like 'sub_%'
      and o.amount_paid > 0
      and d.is_primary and d.verification_status = 'verified'
    order by o.created_at desc, o.stripe_session_id
    limit 1
    on conflict (website_id) do nothing;

    return true;
end;
$$;

create function public.yotion_website_launch_email(p_website_id uuid)
returns table(customer_email text, hostname text, sent_at timestamptz)
language sql stable set search_path = ''
as $$
    select e.customer_email, e.hostname, e.sent_at
    from yotion.website_launch_emails e
    join yotion.websites w on w.id = e.website_id
    where w.id = p_website_id and w.status = 'published';
$$;

create function public.yotion_mark_website_launch_email_sent(p_website_id uuid)
returns void
language sql set search_path = ''
as $$
    update yotion.website_launch_emails set sent_at = now()
    where website_id = p_website_id and sent_at is null;
$$;

revoke all on function public.yotion_publish_with_launch_email(uuid, jsonb),
    public.yotion_website_launch_email(uuid),
    public.yotion_mark_website_launch_email_sent(uuid) from public, anon, authenticated;
grant execute on function public.yotion_publish_with_launch_email(uuid, jsonb),
    public.yotion_website_launch_email(uuid),
    public.yotion_mark_website_launch_email_sent(uuid) to service_role;

commit;
