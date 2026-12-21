-- =============================================================================
-- Seat Sprint NEET Mentorship — Student Booking Details & History Migration
-- Idempotent additive migration for the EXISTING public.bookings table.
-- Run once in Supabase Dashboard -> SQL Editor -> New Query.
-- Existing bookings, time_slots, slot_availability, and enrollments are kept.
-- =============================================================================

-- 1. Add booking detail, history, and hashed-token columns to public.bookings
alter table public.bookings
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists admin_notes text not null default '',
  add column if not exists session_start_time text,
  add column if not exists session_end_time text,
  add column if not exists session_duration_minutes integer,
  add column if not exists status_history jsonb not null default '[]'::jsonb,
  add column if not exists access_token_hash text;

-- 2. Validate admin_notes length and access_token_hash format safely
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'bookings_admin_notes_length_chk'
      and conrelid = 'public.bookings'::regclass
  ) then
    alter table public.bookings
      add constraint bookings_admin_notes_length_chk
      check (char_length(admin_notes) <= 2000);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'bookings_access_token_hash_fmt_chk'
      and conrelid = 'public.bookings'::regclass
  ) then
    alter table public.bookings
      add constraint bookings_access_token_hash_fmt_chk
      check (access_token_hash is null or access_token_hash ~ '^[0-9a-f]{64}$');
  end if;
end $$;

-- 3. Drop any legacy status CHECK constraint, migrate legacy status labels,
--    and enforce the 5 canonical booking statuses.
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.bookings'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.bookings drop constraint %I', c.conname);
  end loop;
end $$;

update public.bookings
set status = 'Confirmed'
where status = 'Confirmed Request';

update public.bookings
set status = 'Pending'
where status not in ('Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled');

alter table public.bookings
  alter column status set default 'Pending';

alter table public.bookings
  add constraint bookings_status_chk
  check (status in ('Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled'));

-- 4. Backfill initial history entry for any pre-existing bookings missing history
update public.bookings
set status_history = jsonb_build_array(
  jsonb_build_object(
    'status', status,
    'note', 'Initial booking record',
    'changed_at', created_at,
    'changed_by', 'system'
  )
)
where status_history is null or jsonb_array_length(status_history) = 0;

create index if not exists bookings_status_date_idx
  on public.bookings (status, appointment_date);

-- 5. Auto-update updated_at whenever a booking row changes
create or replace function public.set_bookings_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at
  before update on public.bookings
  for each row
  execute function public.set_bookings_updated_at();

-- 6. Keep strict RLS & least-privilege grants (zero anon direct access)
alter table public.bookings enable row level security;

revoke all on public.bookings from anon;
grant select, update, delete on public.bookings to authenticated;

drop policy if exists "Authenticated admin reads bookings" on public.bookings;
create policy "Authenticated admin reads bookings"
  on public.bookings for select
  to authenticated
  using (true);

drop policy if exists "Authenticated admin updates bookings" on public.bookings;
create policy "Authenticated admin updates bookings"
  on public.bookings for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin deletes bookings" on public.bookings;
create policy "Authenticated admin deletes bookings"
  on public.bookings for delete
  to authenticated
  using (true);

-- =============================================================================
-- 7. Drop any existing create_booking_atomic overloads so PostgREST resolves cleanly
-- =============================================================================
do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'create_booking_atomic'
  loop
    execute format('drop function if exists %s', fn.sig);
  end loop;
end $$;

-- Atomic booking creation RPC (stores ONLY SHA-256 hash of student access token;
-- prevents double-booking with advisory transaction lock; initializes status = 'Pending')
create or replace function public.create_booking_atomic(
  p_service_id text,
  p_service_title text,
  p_plan_detail text,
  p_price_label text,
  p_amount_inr integer,
  p_regular_amount_inr integer,
  p_has_launch_offer boolean,
  p_student_name text,
  p_email text,
  p_whatsapp text,
  p_stage text,
  p_appointment_date text,
  p_appointment_date_label text,
  p_slot_id text,
  p_preferred_slot text,
  p_test_details text,
  p_help_topics text[],
  p_goal text,
  p_access_token_hash text default null,
  p_session_start_time text default null,
  p_session_end_time text default null,
  p_session_duration_minutes integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_default_status text;
  v_current_status text;
  v_booking_id text;
  v_created_at timestamptz;
  v_updated_at timestamptz;
  v_token_hash text;
  v_history jsonb;
begin
  if p_student_name is null or char_length(trim(p_student_name)) < 2 then
    raise exception 'INVALID_NAME: Please enter your full name.' using errcode = '22023';
  end if;
  if p_email is null or trim(p_email) !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'INVALID_EMAIL: Please enter a valid email address.' using errcode = '22023';
  end if;
  if p_whatsapp is null or char_length(regexp_replace(p_whatsapp, '\D', '', 'g')) < 8 then
    raise exception 'INVALID_WHATSAPP: Please enter a valid WhatsApp number.' using errcode = '22023';
  end if;

  v_token_hash := nullif(lower(trim(coalesce(p_access_token_hash, ''))), '');
  if v_token_hash is not null and v_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'INVALID_TOKEN_HASH' using errcode = '22023';
  end if;

  -- Lock & verify slot availability atomically when a live slot is requested
  if p_appointment_date is not null and p_slot_id is not null then
    perform pg_advisory_xact_lock(hashtext(p_appointment_date || '__' || p_slot_id));

    select ts.default_status into v_default_status
    from public.time_slots ts
    where ts.id = p_slot_id;

    if v_default_status is null then
      raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
    end if;

    select sa.status into v_current_status
    from public.slot_availability sa
    where sa.date_iso = p_appointment_date
      and sa.slot_id = p_slot_id;

    if coalesce(v_current_status, v_default_status) <> 'available' then
      raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
    end if;

    insert into public.slot_availability (date_iso, slot_id, status, updated_at)
    values (p_appointment_date, p_slot_id, 'booked', now())
    on conflict (date_iso, slot_id) do update
      set status = 'booked',
          updated_at = now();
  end if;

  v_history := jsonb_build_array(
    jsonb_build_object(
      'status', 'Pending',
      'note', 'Booking request submitted by student',
      'changed_at', now(),
      'changed_by', 'student'
    )
  );

  insert into public.bookings (
    service_id,
    service_title,
    plan_detail,
    price_label,
    amount_inr,
    regular_amount_inr,
    currency,
    has_launch_offer,
    student_name,
    email,
    whatsapp,
    stage,
    appointment_date,
    appointment_date_label,
    slot_id,
    preferred_slot,
    session_start_time,
    session_end_time,
    session_duration_minutes,
    test_details,
    help_topics,
    goal,
    status,
    admin_notes,
    status_history,
    access_token_hash
  )
  values (
    p_service_id,
    trim(p_service_title),
    trim(coalesce(p_plan_detail, '')),
    trim(coalesce(p_price_label, '')),
    greatest(coalesce(p_amount_inr, 0), 0),
    p_regular_amount_inr,
    'INR',
    coalesce(p_has_launch_offer, false),
    trim(p_student_name),
    lower(trim(p_email)),
    trim(p_whatsapp),
    trim(coalesce(p_stage, '')),
    nullif(trim(coalesce(p_appointment_date, '')), ''),
    nullif(trim(coalesce(p_appointment_date_label, '')), ''),
    nullif(trim(coalesce(p_slot_id, '')), ''),
    trim(coalesce(p_preferred_slot, '')),
    nullif(trim(coalesce(p_session_start_time, '')), ''),
    nullif(trim(coalesce(p_session_end_time, '')), ''),
    p_session_duration_minutes,
    nullif(trim(coalesce(p_test_details, '')), ''),
    coalesce(p_help_topics, array[]::text[]),
    trim(coalesce(p_goal, '')),
    'Pending',
    '',
    v_history,
    v_token_hash
  )
  returning id::text, created_at, updated_at into v_booking_id, v_created_at, v_updated_at;

  return jsonb_build_object(
    'id', v_booking_id,
    'created_at', v_created_at,
    'updated_at', v_updated_at,
    'status', 'Pending'
  );
end;
$$;

revoke all on function public.create_booking_atomic(
  text, text, text, text, integer, integer, boolean, text, text, text, text,
  text, text, text, text, text, text[], text, text, text, text, integer
) from public;
grant execute on function public.create_booking_atomic(
  text, text, text, text, integer, integer, boolean, text, text, text, text,
  text, text, text, text, text, text[], text, text, text, text, integer
) to anon, authenticated;

-- =============================================================================
-- 8. Student Token-Verified Booking Lookup RPCs
--    NEVER exposes bookings by email or WhatsApp alone.
--    NEVER returns access_token_hash to the client.
-- =============================================================================
create or replace function public.get_student_booking_by_token(
  p_booking_id text,
  p_access_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id text;
  v_hash text;
  v_row public.bookings%rowtype;
begin
  v_id := trim(coalesce(p_booking_id, ''));
  v_hash := lower(trim(coalesce(p_access_token_hash, '')));

  if v_id = '' or v_hash !~ '^[0-9a-f]{64}$' then
    return null;
  end if;

  select * into v_row
  from public.bookings b
  where b.id::text = v_id
    and b.access_token_hash is not null
    and b.access_token_hash = v_hash;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_row.id::text,
    'service_id', v_row.service_id,
    'service_title', v_row.service_title,
    'plan_detail', v_row.plan_detail,
    'price_label', v_row.price_label,
    'amount_inr', v_row.amount_inr,
    'regular_amount_inr', v_row.regular_amount_inr,
    'currency', v_row.currency,
    'has_launch_offer', v_row.has_launch_offer,
    'student_name', v_row.student_name,
    'stage', v_row.stage,
    'appointment_date', v_row.appointment_date,
    'appointment_date_label', v_row.appointment_date_label,
    'slot_id', v_row.slot_id,
    'preferred_slot', v_row.preferred_slot,
    'session_start_time', v_row.session_start_time,
    'session_end_time', v_row.session_end_time,
    'session_duration_minutes', v_row.session_duration_minutes,
    'test_details', v_row.test_details,
    'help_topics', v_row.help_topics,
    'goal', v_row.goal,
    'status', v_row.status,
    'admin_notes', v_row.admin_notes,
    'status_history', v_row.status_history,
    'created_at', v_row.created_at,
    'updated_at', v_row.updated_at
  );
end;
$$;

revoke all on function public.get_student_booking_by_token(text, text) from public;
grant execute on function public.get_student_booking_by_token(text, text) to anon, authenticated;

create or replace function public.get_student_bookings_by_tokens(
  p_tokens jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_results jsonb;
begin
  if p_tokens is null or jsonb_typeof(p_tokens) <> 'array' then
    return '[]'::jsonb;
  end if;

  if jsonb_array_length(p_tokens) > 50 then
    raise exception 'TOO_MANY_TOKENS' using errcode = '22023';
  end if;

  select coalesce(jsonb_agg(item order by item->>'created_at' desc), '[]'::jsonb)
  into v_results
  from (
    select jsonb_build_object(
      'id', b.id::text,
      'service_id', b.service_id,
      'service_title', b.service_title,
      'plan_detail', b.plan_detail,
      'price_label', b.price_label,
      'amount_inr', b.amount_inr,
      'regular_amount_inr', b.regular_amount_inr,
      'currency', b.currency,
      'has_launch_offer', b.has_launch_offer,
      'student_name', b.student_name,
      'stage', b.stage,
      'appointment_date', b.appointment_date,
      'appointment_date_label', b.appointment_date_label,
      'slot_id', b.slot_id,
      'preferred_slot', b.preferred_slot,
      'session_start_time', b.session_start_time,
      'session_end_time', b.session_end_time,
      'session_duration_minutes', b.session_duration_minutes,
      'test_details', b.test_details,
      'help_topics', b.help_topics,
      'goal', b.goal,
      'status', b.status,
      'admin_notes', b.admin_notes,
      'status_history', b.status_history,
      'created_at', b.created_at,
      'updated_at', b.updated_at
    ) as item
    from public.bookings b
    join jsonb_to_recordset(p_tokens) as t(id text, token_hash text)
      on b.id::text = trim(coalesce(t.id, ''))
     and b.access_token_hash is not null
     and lower(trim(coalesce(t.token_hash, ''))) ~ '^[0-9a-f]{64}$'
     and b.access_token_hash = lower(trim(t.token_hash))
  ) matched;

  return v_results;
end;
$$;

revoke all on function public.get_student_bookings_by_tokens(jsonb) from public;
grant execute on function public.get_student_bookings_by_tokens(jsonb) to anon, authenticated;

-- =============================================================================
-- 9. Admin Booking Status / Notes / Reschedule RPCs (Authenticated Only)
-- =============================================================================
create or replace function public.admin_update_booking_atomic(
  p_booking_id text,
  p_status text default null,
  p_admin_notes text default null,
  p_note text default null,
  p_reopen_slot boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.bookings%rowtype;
  v_actor text;
  v_next_status text;
  v_next_notes text;
  v_history jsonb;
  v_entry jsonb;
  v_entry_note text;
begin
  if auth.role() <> 'authenticated' then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;

  select * into v_row
  from public.bookings b
  where b.id::text = trim(coalesce(p_booking_id, ''))
  for update;

  if not found then
    raise exception 'BOOKING_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_actor := coalesce(auth.jwt() ->> 'email', 'admin');
  v_next_status := coalesce(nullif(trim(p_status), ''), v_row.status);
  v_next_notes := case when p_admin_notes is null then v_row.admin_notes else left(trim(p_admin_notes), 2000) end;

  if v_next_status not in ('Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled') then
    raise exception 'INVALID_STATUS' using errcode = '22023';
  end if;

  v_history := coalesce(v_row.status_history, '[]'::jsonb);

  if v_next_status <> v_row.status then
    v_entry_note := coalesce(
      nullif(trim(p_note), ''),
      case
        when v_next_status = 'Cancelled' and p_reopen_slot then 'Cancelled by mentor; time slot reopened'
        else 'Status updated to ' || v_next_status
      end
    );
    v_entry := jsonb_build_object(
      'status', v_next_status,
      'note', left(v_entry_note, 500),
      'changed_at', now(),
      'changed_by', v_actor
    );
    v_history := v_history || jsonb_build_array(v_entry);
  elsif p_admin_notes is not null and v_next_notes <> v_row.admin_notes then
    v_entry := jsonb_build_object(
      'status', v_next_status,
      'note', 'Admin instructions updated',
      'changed_at', now(),
      'changed_by', v_actor
    );
    v_history := v_history || jsonb_build_array(v_entry);
  end if;

  -- Reopen slot when cancelling if requested
  if v_next_status = 'Cancelled'
     and p_reopen_slot
     and v_row.appointment_date is not null
     and v_row.slot_id is not null then
    perform pg_advisory_xact_lock(hashtext(v_row.appointment_date || '__' || v_row.slot_id));
    insert into public.slot_availability (date_iso, slot_id, status, updated_at)
    values (v_row.appointment_date, v_row.slot_id, 'available', now())
    on conflict (date_iso, slot_id) do update
      set status = 'available',
          updated_at = now();
  end if;

  update public.bookings
  set status = v_next_status,
      admin_notes = v_next_notes,
      status_history = v_history,
      updated_at = now()
  where id = v_row.id
  returning * into v_row;

  return to_jsonb(v_row) - 'access_token_hash';
end;
$$;

revoke all on function public.admin_update_booking_atomic(text, text, text, text, boolean) from public;
grant execute on function public.admin_update_booking_atomic(text, text, text, text, boolean) to authenticated;

create or replace function public.admin_reschedule_booking_atomic(
  p_booking_id text,
  p_new_date text,
  p_new_date_label text,
  p_new_slot_id text,
  p_new_preferred_slot text,
  p_new_start_time text default null,
  p_new_end_time text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.bookings%rowtype;
  v_old_key text;
  v_new_key text;
  v_first_key text;
  v_second_key text;
  v_default_status text;
  v_current_status text;
  v_actor text;
  v_history jsonb;
  v_entry jsonb;
begin
  if auth.role() <> 'authenticated' then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;

  if p_new_date is null or p_new_date !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'INVALID_DATE' using errcode = '22023';
  end if;
  if p_new_slot_id is null or trim(p_new_slot_id) = '' then
    raise exception 'INVALID_SLOT' using errcode = '22023';
  end if;

  select * into v_row
  from public.bookings b
  where b.id::text = trim(coalesce(p_booking_id, ''))
  for update;

  if not found then
    raise exception 'BOOKING_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_old_key := case
    when v_row.appointment_date is not null and v_row.slot_id is not null
      then v_row.appointment_date || '__' || v_row.slot_id
    else null
  end;
  v_new_key := p_new_date || '__' || trim(p_new_slot_id);

  -- Acquire advisory locks in deterministic order to avoid deadlocks and double-booking
  if v_old_key is not null and v_old_key <> v_new_key then
    v_first_key := least(v_old_key, v_new_key);
    v_second_key := greatest(v_old_key, v_new_key);
    perform pg_advisory_xact_lock(hashtext(v_first_key));
    perform pg_advisory_xact_lock(hashtext(v_second_key));
  else
    perform pg_advisory_xact_lock(hashtext(v_new_key));
  end if;

  select ts.default_status into v_default_status
  from public.time_slots ts
  where ts.id = trim(p_new_slot_id);

  if v_default_status is null then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  -- Prevent double-booking when moving to a different slot (or reactivating a cancelled slot)
  if v_old_key is distinct from v_new_key or v_row.status = 'Cancelled' then
    select sa.status into v_current_status
    from public.slot_availability sa
    where sa.date_iso = p_new_date
      and sa.slot_id = trim(p_new_slot_id);

    if coalesce(v_current_status, v_default_status) <> 'available' then
      raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
    end if;
  end if;

  -- Free old slot if changing slots
  if v_row.appointment_date is not null
     and v_row.slot_id is not null
     and v_old_key is distinct from v_new_key then
    insert into public.slot_availability (date_iso, slot_id, status, updated_at)
    values (v_row.appointment_date, v_row.slot_id, 'available', now())
    on conflict (date_iso, slot_id) do update
      set status = 'available',
          updated_at = now();
  end if;

  -- Lock new slot as booked
  insert into public.slot_availability (date_iso, slot_id, status, updated_at)
  values (p_new_date, trim(p_new_slot_id), 'booked', now())
  on conflict (date_iso, slot_id) do update
    set status = 'booked',
        updated_at = now();

  v_actor := coalesce(auth.jwt() ->> 'email', 'admin');
  v_entry := jsonb_build_object(
    'status', 'Rescheduled',
    'note', left(coalesce(nullif(trim(p_note), ''), 'Session rescheduled by mentor'), 500),
    'changed_at', now(),
    'changed_by', v_actor,
    'previous_date', coalesce(v_row.appointment_date_label, v_row.appointment_date),
    'previous_slot', v_row.preferred_slot,
    'new_date', coalesce(nullif(trim(p_new_date_label), ''), p_new_date),
    'new_slot', trim(p_new_preferred_slot)
  );
  v_history := coalesce(v_row.status_history, '[]'::jsonb) || jsonb_build_array(v_entry);

  update public.bookings
  set appointment_date = p_new_date,
      appointment_date_label = coalesce(nullif(trim(p_new_date_label), ''), p_new_date),
      slot_id = trim(p_new_slot_id),
      preferred_slot = trim(p_new_preferred_slot),
      session_start_time = nullif(trim(coalesce(p_new_start_time, '')), ''),
      session_end_time = nullif(trim(coalesce(p_new_end_time, '')), ''),
      status = 'Rescheduled',
      status_history = v_history,
      updated_at = now()
  where id = v_row.id
  returning * into v_row;

  return to_jsonb(v_row) - 'access_token_hash';
end;
$$;

revoke all on function public.admin_reschedule_booking_atomic(text, text, text, text, text, text, text, text) from public;
grant execute on function public.admin_reschedule_booking_atomic(text, text, text, text, text, text, text, text) to authenticated;
