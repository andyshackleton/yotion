alter table yotion.outreach add column business_id uuid references yotion.outreach_prospects(id) on delete restrict;
create index outreach_business_id_idx on yotion.outreach(business_id);
create view yotion.business_outreach_history with (security_invoker=true) as
select business_id,id as outreach_id,website_id,created_at,invitation_started_at,invitation_sent_at,first_visited_at,last_visited_at,opted_out_at
from yotion.outreach where business_id is not null;
revoke all on yotion.business_outreach_history from public,anon,authenticated;
grant select on yotion.business_outreach_history to service_role;
create view yotion.business_outreach_summary with (security_invoker=true) as
select p.id as business_id,count(o.id) as outreach_count,count(o.invitation_sent_at) as invitation_count,max(o.invitation_sent_at) as last_invited_at,coalesce(bool_or(o.opted_out_at is not null),false) as has_objection
from yotion.outreach_prospects p left join yotion.outreach o on o.business_id=p.id group by p.id;
revoke all on yotion.business_outreach_summary from public,anon,authenticated;
grant select on yotion.business_outreach_summary to service_role;
