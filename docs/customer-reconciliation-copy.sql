create table public.yotion_reconciliation_copy (website_id uuid primary key references yotion.websites(id) on delete cascade, source_hash text not null, copy jsonb not null);
alter table public.yotion_reconciliation_copy enable row level security;
revoke all on public.yotion_reconciliation_copy from public,anon,authenticated;
grant select,insert,update,delete on public.yotion_reconciliation_copy to service_role;