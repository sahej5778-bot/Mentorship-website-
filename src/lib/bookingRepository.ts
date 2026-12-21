import { buildSlotOverrideKey } from '../data/slotConfig';
import {
  BookingRecord,
  SlotOverridesMap,
  SlotPeriod,
  SlotStatus,
  TimeSlotDefinition,
} from '../types/seatSprint';
import { supabase } from './supabaseClient';

export type BackendSyncState = 'checking' | 'connected' | 'setup-required' | 'unconfigured';

interface DbTimeSlotRow {
  id: string;
  period: SlotPeriod;
  time_range: string;
  default_status: SlotStatus;
  sort_order: number;
}

interface DbSlotAvailabilityRow {
  date_iso: string;
  slot_id: string;
  status: SlotStatus;
}

interface DbBookingRow {
  id: string;
  service_id: BookingRecord['serviceId'];
  service_title: string;
  plan_detail: string;
  price_label: string;
  amount_inr: number;
  regular_amount_inr: number | null;
  currency: 'INR';
  has_launch_offer: boolean;
  student_name: string;
  email: string;
  whatsapp: string;
  stage: string;
  appointment_date: string | null;
  appointment_date_label: string | null;
  slot_id: string | null;
  preferred_slot: string;
  test_details: string | null;
  help_topics: string[] | null;
  goal: string;
  status: 'Confirmed Request';
  created_at: string;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    (error.message?.includes('Could not find the table') ?? false)
  );
}

function mapBookingRow(row: DbBookingRow): BookingRecord {
  return {
    id: row.id,
    serviceId: row.service_id,
    serviceTitle: row.service_title,
    planDetail: row.plan_detail,
    priceLabel: row.price_label,
    amountInr: row.amount_inr,
    regularAmountInr: row.regular_amount_inr ?? undefined,
    currency: row.currency,
    hasLaunchOffer: row.has_launch_offer,
    studentName: row.student_name,
    email: row.email,
    whatsapp: row.whatsapp,
    stage: row.stage,
    appointmentDate: row.appointment_date ?? undefined,
    appointmentDateLabel: row.appointment_date_label ?? undefined,
    slotId: row.slot_id ?? undefined,
    preferredSlot: row.preferred_slot,
    testDetails: row.test_details ?? undefined,
    helpTopics: row.help_topics && row.help_topics.length > 0 ? row.help_topics : undefined,
    goal: row.goal,
    createdAt: row.created_at,
    status: row.status,
  };
}

export async function fetchPublicSchedule(): Promise<{
  state: BackendSyncState;
  timeSlots?: TimeSlotDefinition[];
  slotOverrides?: SlotOverridesMap;
}> {
  if (!supabase) {
    return { state: 'unconfigured' };
  }

  const [slotsRes, availabilityRes] = await Promise.all([
    supabase.from('time_slots').select('*').order('sort_order', { ascending: true }),
    supabase.from('slot_availability').select('date_iso, slot_id, status'),
  ]);

  if (slotsRes.error || availabilityRes.error) {
    const err = slotsRes.error ?? availabilityRes.error;
    if (isMissingTableError(err)) {
      return { state: 'setup-required' };
    }
    return { state: 'setup-required' };
  }

  const timeSlots: TimeSlotDefinition[] = ((slotsRes.data as DbTimeSlotRow[]) ?? []).map((row) => ({
    id: row.id,
    period: row.period,
    timeRange: row.time_range,
    defaultStatus: row.default_status,
  }));

  const slotOverrides: SlotOverridesMap = {};
  ((availabilityRes.data as DbSlotAvailabilityRow[]) ?? []).forEach((row) => {
    slotOverrides[buildSlotOverrideKey(row.date_iso, row.slot_id)] = row.status;
  });

  return { state: 'connected', timeSlots, slotOverrides };
}

export async function submitBookingToSupabase(
  record: Omit<BookingRecord, 'id' | 'createdAt' | 'status'>
): Promise<
  | { ok: true; id: string; createdAt: string; status: 'Confirmed Request' }
  | { ok: false; code: 'SLOT_UNAVAILABLE' | 'SETUP_REQUIRED' | 'ERROR'; error: string }
> {
  if (!supabase) {
    return { ok: false, code: 'SETUP_REQUIRED', error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase.rpc('create_booking_atomic', {
    p_service_id: record.serviceId,
    p_service_title: record.serviceTitle,
    p_plan_detail: record.planDetail,
    p_price_label: record.priceLabel,
    p_amount_inr: record.amountInr ?? 0,
    p_regular_amount_inr: record.regularAmountInr ?? null,
    p_has_launch_offer: Boolean(record.hasLaunchOffer),
    p_student_name: record.studentName,
    p_email: record.email ?? '',
    p_whatsapp: record.whatsapp ?? '',
    p_stage: record.stage,
    p_appointment_date: record.appointmentDate ?? null,
    p_appointment_date_label: record.appointmentDateLabel ?? null,
    p_slot_id: record.slotId ?? null,
    p_preferred_slot: record.preferredSlot,
    p_test_details: record.testDetails ?? null,
    p_help_topics: record.helpTopics ?? [],
    p_goal: record.goal ?? '',
  });

  if (error) {
    if (error.message?.includes('SLOT_UNAVAILABLE')) {
      return {
        ok: false,
        code: 'SLOT_UNAVAILABLE',
        error: 'This time slot has already been booked or marked unavailable. Please select another slot.',
      };
    }
    if (isMissingTableError(error) || error.code === 'PGRST202') {
      return {
        ok: false,
        code: 'SETUP_REQUIRED',
        error: 'Supabase tables or booking function are missing. Run supabase/schema.sql in your Supabase SQL Editor.',
      };
    }
    if (error.code === '42501') {
      return {
        ok: false,
        code: 'SETUP_REQUIRED',
        error: 'Supabase permission denied. Re-run the GRANT statements from supabase/schema.sql in your Supabase SQL Editor.',
      };
    }
    return {
      ok: false,
      code: 'ERROR',
      error: error.message || 'Unable to save booking to Supabase. Please try again.',
    };
  }

  const payload = data as { id: string; created_at: string; status: 'Confirmed Request' };
  return {
    ok: true,
    id: payload.id,
    createdAt: payload.created_at,
    status: payload.status ?? 'Confirmed Request',
  };
}

export async function fetchAdminBookings(): Promise<{
  ok: boolean;
  bookings: BookingRecord[];
  error?: string;
}> {
  if (!supabase) return { ok: false, bookings: [], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { ok: false, bookings: [], error: error.message };
  }
  return {
    ok: true,
    bookings: ((data as DbBookingRow[]) ?? []).map(mapBookingRow),
  };
}

export async function upsertSlotAvailabilityInDb(
  dateIso: string,
  slotId: string,
  status: SlotStatus
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('slot_availability').upsert(
    {
      date_iso: dateIso,
      slot_id: slotId,
      status,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'date_iso,slot_id' }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function insertTimeSlotInDb(
  slot: TimeSlotDefinition,
  sortOrder: number
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('time_slots').insert({
    id: slot.id,
    period: slot.period,
    time_range: slot.timeRange,
    default_status: slot.defaultStatus,
    sort_order: sortOrder,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateTimeSlotInDb(
  slotId: string,
  period: SlotPeriod,
  timeRange: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('time_slots')
    .update({ period, time_range: timeRange })
    .eq('id', slotId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteTimeSlotInDb(slotId: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('time_slots').delete().eq('id', slotId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function cancelBookingInDb(
  bookingId: string,
  reopenSlot: boolean
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.rpc('cancel_booking_atomic', {
    p_booking_id: bookingId,
    p_reopen_slot: reopenSlot,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
