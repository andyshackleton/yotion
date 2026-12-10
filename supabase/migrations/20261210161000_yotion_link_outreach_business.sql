create function yotion.link_outreach_business() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.brief->>'businessId' is not null then
 new.business_id := (new.brief->>'businessId')::uuid;
 perform pg_advisory_xact_lock(hashtextextended('yotion-business-outreach:'||new.business_id::text,0));
 if exists(select 1 from yotion.outreach where business_id=new.business_id) then
 raise exception 'Business already has an outreach record' using errcode='23505';
 end if;
 end if;
 return new;
end;
$$;
revoke all on function yotion.link_outreach_business() from public,anon,authenticated;
create trigger link_outreach_business before insert on yotion.outreach for each row execute function yotion.link_outreach_business();
