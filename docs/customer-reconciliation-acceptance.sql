create function public.yotion_admin_accept_customer_reconciliation(p_website_id uuid,p_order_reference uuid,p_request_id uuid,p_expected_config jsonb,p_expected_status text,p_expected_facts jsonb,p_expected_school text,p_expected_notes text,p_expected_details jsonb,p_config jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
declare w yotion.websites%rowtype; o yotion.paid_orders%rowtype; d yotion.demo_requests%rowtype; s yotion.order_setup%rowtype;
begin
 perform 1 from yotion.demo_conversion_intents where order_reference=p_order_reference and request_id=p_request_id and website_id=p_website_id and consumed_at is not null for update;
 if not found then return false; end if;
 select * into d from yotion.demo_requests where id=p_request_id for update;
 if not found or d.preparation_facts is distinct from p_expected_facts or d.school is distinct from p_expected_school or d.notes is distinct from p_expected_notes or d.preparation_facts->>'version' is distinct from '1' then return false; end if;
 select * into w from yotion.websites where id=p_website_id for update;
 if not found or w.request_id is distinct from p_request_id or w.config is distinct from p_expected_config or w.status is distinct from p_expected_status then return false; end if;
 select * into o from yotion.paid_orders where order_reference=p_order_reference and website_id=p_website_id for update;
 if not found then return false; end if;
 select * into s from yotion.order_setup where stripe_session_id=o.stripe_session_id for update;
 if not found or s.submitted_at is null or s.details is distinct from p_expected_details then return false; end if;
 if w.config is not distinct from p_config then return true; end if;
 return public.yotion_admin_save_website_by_id(p_website_id,p_config);
end $$;
revoke all on function public.yotion_admin_accept_customer_reconciliation(uuid,uuid,uuid,jsonb,text,jsonb,text,text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.yotion_admin_accept_customer_reconciliation(uuid,uuid,uuid,jsonb,text,jsonb,text,text,jsonb,jsonb) to service_role;
