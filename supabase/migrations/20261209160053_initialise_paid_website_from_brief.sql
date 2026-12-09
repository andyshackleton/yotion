begin;

-- Use the same starter configuration for the insert trigger and the comparison
-- that protects drafts which an administrator has already edited.
create function yotion.website_starter_config(p_school text, p_theme text, p_email text)
returns jsonb language sql immutable set search_path = ''
as $$
  select jsonb_build_object(
    'version', 1,
    'branding', jsonb_build_object('schoolName', p_school, 'colour', p_theme),
    'hero', jsonb_build_object('eyebrow', 'DRIVING LESSONS', 'headline', 'Your road to feeling confident.', 'description', 'Get in touch to discuss driving lessons and availability.', 'primaryCtaLabel', 'Contact Us', 'primaryCtaTarget', '#enquire'),
    'lessons', jsonb_build_object('heading', 'Driving lessons', 'intro', 'Get in touch to discuss lesson options and availability.', 'items', '[]'::jsonb),
    'instructor', jsonb_build_object('heading', 'Meet your instructor', 'biography', 'Get in touch to discuss your driving goals.'),
    'teachingAreas', jsonb_build_object('heading', 'Where we teach', 'areas', '[]'::jsonb),
    'reviews', jsonb_build_object('heading', 'What learners say', 'items', '[]'::jsonb),
    'faq', jsonb_build_object('heading', 'Common questions', 'items', '[]'::jsonb),
    'contact', jsonb_build_object('heading', 'Get in touch', 'description', 'Ask about lesson availability and next steps.', 'email', coalesce(p_email, '')),
    'assistant', jsonb_build_object('enabled', false, 'knowledge', '[]'::jsonb, 'unansweredQuestions', '[]'::jsonb, 'fallbackMessage', 'Please use the enquiry form to ask the instructor.')
  );
$$;

create or replace function yotion.initialize_website_draft_config()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.config is null then
    new.config := yotion.website_starter_config(new.school_name, new.theme, new.contact_email);
  end if;
  return new;
end;
$$;

create function public.yotion_admin_initialise_paid_website(p_order_reference uuid, p_website_id uuid, p_config jsonb)
returns boolean language plpgsql set search_path = ''
as $$
begin
  perform 1
  from yotion.websites w
  join yotion.paid_orders o on o.website_id = w.id
  join yotion.order_setup s on s.stripe_session_id = o.stripe_session_id
  where w.id = p_website_id and o.order_reference = p_order_reference
    and s.submitted_at is not null and w.status = 'draft'
    and w.updated_at = w.created_at
    and (w.config is null or w.config = yotion.website_starter_config(w.school_name, w.theme, w.contact_email))
  for update of w;
  if not found then return false; end if;
  return public.yotion_admin_save_website_by_id(p_website_id, p_config);
end;
$$;

revoke all on function public.yotion_admin_initialise_paid_website(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.yotion_admin_initialise_paid_website(uuid, uuid, jsonb) to service_role;

commit;
