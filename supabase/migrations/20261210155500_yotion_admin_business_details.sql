create function public.yotion_admin_business_details(p_id uuid) returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object(
 'profiles',coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'url',url) order by kind,url) from yotion.business_digital_profiles where business_id=p_id),'[]'::jsonb),
 'contacts',coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'destination',destination,'source_url',source_url) order by kind,destination) from yotion.business_contact_channels where business_id=p_id),'[]'::jsonb),
 'addresses',coalesce((select jsonb_agg(jsonb_build_object('raw_address',raw_address,'suitability',suitability,'delivery_status',delivery_status,'source_url',source_url)) from yotion.business_correspondence_addresses where business_id=p_id),'[]'::jsonb),
 'sources',coalesce((select jsonb_agg(source_url order by source_url) from yotion.business_source_evidence where business_id=p_id),'[]'::jsonb),
 'history',coalesce((select jsonb_agg(to_jsonb(h) order by created_at desc) from yotion.business_outreach_history h where business_id=p_id),'[]'::jsonb),
 'duplicates',coalesce((select jsonb_agg(to_jsonb(d)) from yotion.business_duplicate_candidates d where business_id=p_id or possible_duplicate_id=p_id),'[]'::jsonb)
) from yotion.outreach_prospects where id=p_id
$$;
revoke all on function public.yotion_admin_business_details(uuid) from public,anon,authenticated;
grant execute on function public.yotion_admin_business_details(uuid) to service_role;
