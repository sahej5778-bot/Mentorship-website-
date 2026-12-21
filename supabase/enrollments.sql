-- =============================================================================
-- Seat Sprint NEET Mentorship — Free Enrollment + Telegram Onboarding Schema
-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query.
-- Existing tables (time_slots, slot_availability, bookings) are untouched.
-- =============================================================================

-- 1. Free Enrollments Table
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  whatsapp text not null check (char_length(trim(whatsapp)) between 8 and 24),
  whatsapp_digits text not null check (char_length(whatsapp_digits) between 8 and 15),
  preparation_stage text not null check (char_length(trim(preparation_stage)) between 2 and 80),
  service_id text not null check (service_id in ('chat-7d', 'one-to-one', 'test-analysis', 'long-term')),
  service_title text not null check (char_length(trim(service_title)) between 2 and 160),
  plan_variant text not null default '' check (char_length(plan_variant) <= 120),
  main_goal text not null default '' check (char_length(main_goal) <= 1000),
  status text not null default 'New' check (status in ('New', 'Contacted', 'Onboarding', 'Active', 'Completed')),
  admin_notes text not null default '' check (char_length(admin_notes) <= 2000),
  source text not null default 'website_free_enrollment',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists enrollments_created_at_idx on public.enrollments (created_at desc);
create index if not exists enrollments_status_idx on public.enrollments (status);
create index if not exists enrollments_service_idx on public.enrollments (service_id);
create index if not exists enrollments_email_service_idx on public.enrollments (lower(email), service_id, created_at desc);
create index if not exists enrollments_whatsapp_service_idx on public.enrollments (whatsapp_digits, service_id, created_at desc);

-- Auto-update updated_at on admin edits
create or replace function public.set_enrollments_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists enrollments_set_updated_at on public.enrollments;
create trigger enrollments_set_updated_at
  before update on public.enrollments
  for each row
  execute function public.set_enrollments_updated_at();

-- =============================================================================
-- Row-Level Security (RLS) & Least-Privilege Grants
-- Student records and private admin notes are NEVER publicly readable.
-- =============================================================================
alter table public.enrollments enable row level security;

drop policy if exists "Authenticated admin reads enrollments" on public.enrollments;
create policy "Authenticated admin reads enrollments"
  on public.enrollments for select
  to authenticated
  using (true);

drop policy if exists "Authenticated admin updates enrollments" on public.enrollments;
create policy "Authenticated admin updates enrollments"
  on public.enrollments for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin deletes enrollments" on public.enrollments;
create policy "Authenticated admin deletes enrollments"
  on public.enrollments for delete
  to authenticated
  using (true);

grant usage on schema public to anon, authenticated;

-- Strictly deny direct table access to anonymous visitors
revoke all on public.enrollments from anon;
grant select, update, delete on public.enrollments to authenticated;

-- =============================================================================
-- Atomic Public Enrollment RPC
-- Validates inputs, blocks spam & duplicate submissions, and enforces
-- default 'New' status with empty admin notes server-side.
-- =============================================================================
create or replace function public.submit_enrollment_atomic(
  p_full_name text,
  p_email text,
  p_whatsapp text,
  p_preparation_stage text,
  p_service_id text,
  p_service_title text,
  p_plan_variant text default '',
  p_main_goal text default '',
  p_honeypot text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_name text := trim(coalesce(p_full_name, ''));
  v_clean_email text := lower(trim(coalesce(p_email, '')));
  v_clean_whatsapp text := trim(coalesce(p_whatsapp, ''));
  v_whatsapp_digits text := regexp_replace(v_clean_whatsapp, '\D', '', 'g');
  v_clean_stage text := trim(coalesce(p_preparation_stage, ''));
  v_clean_title text := trim(coalesce(p_service_title, ''));
  v_clean_variant text := trim(coalesce(p_plan_variant, ''));
  v_clean_goal text := trim(coalesce(p_main_goal, ''));
  v_recent_count integer;
  v_duplicate_exists boolean;
  v_enrollment public.enrollments%rowtype;
begin
  -- Honeypot spam check (hidden field should always stay empty)
  if trim(coalesce(p_honeypot, '')) <> '' then
    raise exception 'SPAM_DETECTED: Unable to process submission.';
  end if;

  -- Server-side field validation
  if char_length(v_clean_name) < 2 or char_length(v_clean_name) > 120 then
    raise exception 'Please enter your full name (2–120 characters).';
  end if;

  if v_clean_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please enter a valid email address.';
  end if;

  if char_length(v_whatsapp_digits) < 8 or char_length(v_whatsapp_digits) > 15 then
    raise exception 'Please enter a valid WhatsApp number (8–15 digits).';
  end if;

  if char_length(v_clean_stage) < 2 or char_length(v_clean_stage) > 80 then
    raise exception 'Please select your NEET preparation stage.';
  end if;

  if p_service_id not in ('chat-7d', 'one-to-one', 'test-analysis', 'long-term') then
    raise exception 'Invalid mentorship service selected.';
  end if;

  if char_length(v_clean_title) < 2 or char_length(v_clean_title) > 160 then
    raise exception 'Selected mentorship service is invalid.';
  end if;

  if char_length(v_clean_variant) > 120 then
    raise exception 'Selected plan detail is too long.';
  end if;

  if char_length(v_clean_goal) > 1000 then
    raise exception 'Main goal or problem must be 1,000 characters or fewer.';
  end if;

  -- Serialize concurrent submissions from the same email/WhatsApp
  perform pg_advisory_xact_lock(hashtext('enroll_email__' || v_clean_email));
  perform pg_advisory_xact_lock(hashtext('enroll_wa__' || v_whatsapp_digits));

  -- Rate-limit spam: max 3 enrollments per email or WhatsApp in 15 minutes
  select count(*) into v_recent_count
    from public.enrollments
    where created_at >= now() - interval '15 minutes'
      and (lower(email) = v_clean_email or whatsapp_digits = v_whatsapp_digits);

  if v_recent_count >= 3 then
    raise exception 'RATE_LIMITED: Too many submissions recently. Please wait a few minutes and try again.';
  end if;

  -- Duplicate check: prevent enrolling again for the same service within 24 hours
  select exists (
    select 1
      from public.enrollments
      where service_id = p_service_id
        and created_at >= now() - interval '24 hours'
        and (lower(email) = v_clean_email or whatsapp_digits = v_whatsapp_digits)
  ) into v_duplicate_exists;

  if v_duplicate_exists then
    raise exception 'DUPLICATE_ENROLLMENT: You have already enrolled for this mentorship service recently. Please join our private Telegram channel — I will reach out on WhatsApp shortly.';
  end if;

  -- Insert strictly with server-controlled status='New' and empty admin_notes
  insert into public.enrollments (
    full_name,
    email,
    whatsapp,
    whatsapp_digits,
    preparation_stage,
    service_id,
    service_title,
    plan_variant,
    main_goal,
    status,
    admin_notes,
    source
  )
  values (
    v_clean_name,
    v_clean_email,
    v_clean_whatsapp,
    v_whatsapp_digits,
    v_clean_stage,
    p_service_id,
    v_clean_title,
    v_clean_variant,
    v_clean_goal,
    'New',
    '',
    'website_free_enrollment'
  )
  returning * into v_enrollment;

  return jsonb_build_object(
    'id', v_enrollment.id,
    'status', v_enrollment.status,
    'created_at', v_enrollment.created_at
  );
end;
$$;

grant execute on function public.submit_enrollment_atomic(
  text, text, text, text, text, text, text, text, text
) to anon, authenticated;
