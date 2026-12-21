import { buildSlotOverrideKey } from '../data/slotConfig';
import {
  BookingHistoryEntry,
  BookingRecord,
  BookingStatus,
  SlotOverridesMap,
  SlotPeriod,
  SlotStatus,
  TimeSlotDefinition,
} from '../types/seatSprint';
import { normalizeBookingStatus } from './bookingTime';
import {
  BookingTokenMap,
  hashBookingAccessToken,
  isValidRawTokenFormat,
} from './bookingTokens';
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

interface DbHistoryEntry {
  status?: string;
  note?: string;
  changed_at?: string;
  changed_by?: string;
  previous_date?: string;
  previous_slot?: string;
  new_date?: string;
  new_slot?: string;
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
  email?: string | null;
  whatsapp?: string | null;
  stage: string;
  appointment_date: string | null;
  appointment_date_label: string | null;
  slot_id: string | null;
  preferred_slot: string;
  session_start_time?: string | null;
  session_end_time?: string | null;
  session_duration_minutes?: number | null;
  test_details: string | null;
  help_topics: string[] | null;
  goal: string;
  admin_notes?: string | null;
  status_history?: DbHistoryEntry[] | null;
  status: string;
  created_at: string;
  updated_at?: string | null;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    (error.message?.includes('Could not find the table') ?? false)
  );
}

function isMissingRpcError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = error.message ?? '';
  return (
    error.code === 'PGRST202' ||
    error.code === '42883' ||
    msg.includes('Could not find the function') ||
    msg.includes('in the schema cache')
  );
}

let cachedCreateRpcMode: 'auto' | 'v2' | 'legacy' = 'auto';

function mapStatusHistory(raw: DbHistoryEntry[] | null | undefined): BookingHistoryEntry[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  return raw.map((entry) => ({
    status: normalizeBookingStatus(entry.status),
    note: typeof entry.note === 'string' ? entry.note : '',
    changedAt: typeof entry.changed_at === 'string' ? entry.changed_at : '',
    changedBy: typeof entry.changed_by === 'string' ? entry.changed_by : 'system',
    previousDate: typeof entry.previous_date === 'string' ? entry.previous_date : undefined,
    previousSlot: typeof entry.previous_slot === 'string' ? entry.previous_slot : undefined,
    newDate: typeof entry.new_date === 'string' ? entry.new_date : undefined,
    newSlot: typeof entry.new_slot === 'string' ? entry.new_slot : undefined,
  }));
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
    email: row.email ?? undefined,
    whatsapp: row.whatsapp ?? undefined,
    stage: row.stage,
    appointmentDate: row.appointment_date ?? undefined,
    appointmentDateLabel: row.appointment_date_label ?? undefined,
    slotId: row.slot_id ?? undefined,
    preferredSlot: row.preferred_slot,
    sessionStartTime: row.session_start_time ?? undefined,
    sessionEndTime: row.session_end_time ?? undefined,
    sessionDurationMinutes: row.session_duration_minutes ?? undefined,
    testDetails: row.test_details ?? undefined,
    helpTopics: row.help_topics && row.help_topics.length > 0 ? row.help_topics : undefined,
    goal: row.goal,
    adminNotes: row.admin_notes ?? undefined,
    statusHistory: mapStatusHistory(row.status_history),
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? undefined,
    status: normalizeBookingStatus(row.status),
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

  try {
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
  } catch {
    return { state: 'setup-required' };
  }
}

export async function submitBookingToSupabase(
  record: Omit<BookingRecord, 'id' | 'createdAt' | 'status'>,
  accessTokenHash?: string
): Promise<
  | { ok: true; id: string; createdAt: string; updatedAt?: string; status: BookingStatus; usedLegacyRpc?: boolean }
  | { ok: false; code: 'SLOT_UNAVAILABLE' | 'SETUP_REQUIRED' | 'ERROR'; error: string }
> {
  if (!supabase) {
    return { ok: false, code: 'SETUP_REQUIRED', error: 'Supabase is not configured.' };
  }

  const basePayload = {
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
  };

  let usedLegacyRpc = false;
  let data: unknown = null;
  let error: { code?: string; message?: string } | null = null;

  try {
    if (cachedCreateRpcMode !== 'legacy') {
      const v2Res = await supabase.rpc('create_booking_atomic', {
        ...basePayload,
        p_access_token_hash: accessTokenHash ?? null,
        p_session_start_time: record.sessionStartTime ?? null,
        p_session_end_time: record.sessionEndTime ?? null,
        p_session_duration_minutes: record.sessionDurationMinutes ?? null,
      });
      data = v2Res.data;
      error = v2Res.error;
      if (!error) {
        cachedCreateRpcMode = 'v2';
      } else if (isMissingRpcError(error)) {
        cachedCreateRpcMode = 'legacy';
      }
    }

    // Backward-compatibility: if the new SQL migration hasn't been executed yet,
    // use the original 18-parameter signature so bookings always save.
    if (cachedCreateRpcMode === 'legacy') {
      usedLegacyRpc = true;
      const legacyRes = await supabase.rpc('create_booking_atomic', basePayload);
      data = legacyRes.data;
      error = legacyRes.error;
    }
  } catch (err) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Network error while saving booking to Supabase. Please check your connection and try again.';
    return {
      ok: false,
      code: 'ERROR',
      error: message,
    };
  }

  if (error) {
    const msg = error.message ?? '';
    if (msg.toUpperCase().includes('SLOT_UNAVAILABLE')) {
      return {
        ok: false,
        code: 'SLOT_UNAVAILABLE',
        error: 'This time slot has already been booked or marked unavailable. Please select another slot.',
      };
    }
    if (isMissingTableError(error) || isMissingRpcError(error)) {
      return {
        ok: false,
        code: 'SETUP_REQUIRED',
        error: 'Supabase booking function is missing. Run supabase/booking_details_migration.sql in your Supabase SQL Editor.',
      };
    }
    if (error.code === '42501') {
      return {
        ok: false,
        code: 'SETUP_REQUIRED',
        error: 'Supabase permission denied. Re-run the GRANT statements from supabase/booking_details_migration.sql in your Supabase SQL Editor.',
      };
    }
    return {
      ok: false,
      code: 'ERROR',
      error: msg || 'Unable to save booking to Supabase. Please try again.',
    };
  }

  const rawPayload = Array.isArray(data) ? data[0] : data;
  const payload = rawPayload as
    | {
        id?: string | number;
        created_at?: string;
        updated_at?: string;
        status?: string;
      }
    | null
    | undefined;

  if (!payload || payload.id === undefined || payload.id === null || String(payload.id).trim() === '') {
    return {
      ok: false,
      code: 'ERROR',
      error: 'The database did not confirm a booking ID. Please try again.',
    };
  }

  return {
    ok: true,
    id: String(payload.id),
    createdAt: payload.created_at ?? new Date().toISOString(),
    updatedAt: payload.updated_at,
    status: normalizeBookingStatus(payload.status),
    usedLegacyRpc,
  };
}

/**
 * Securely refreshes a student's bookings using SHA-256 hashes of locally held access tokens.
 * Never queries or exposes records by email or WhatsApp alone.
 */
export async function fetchStudentBookingsByTokens(tokenMap: BookingTokenMap): Promise<{
  ok: boolean;
  bookings: BookingRecord[];
  setupRequired?: boolean;
  error?: string;
}> {
  if (!supabase) {
    return { ok: false, bookings: [], error: 'Supabase is not configured.' };
  }

  const entries = Object.entries(tokenMap)
    .filter(([id, rawToken]) => Boolean(id) && isValidRawTokenFormat(rawToken))
    .slice(0, 50);

  if (entries.length === 0) {
    return { ok: true, bookings: [] };
  }

  const hashedPayload = await Promise.all(
    entries.map(async ([id, rawToken]) => ({
      id,
      token_hash: await hashBookingAccessToken(rawToken),
    }))
  );

  const { data, error } = await supabase.rpc('get_student_bookings_by_tokens', {
    p_tokens: hashedPayload,
  });

  if (error) {
    if (isMissingRpcError(error)) {
      return { ok: false, bookings: [], setupRequired: true };
    }
    return { ok: false, bookings: [], error: error.message };
  }

  const rows = Array.isArray(data) ? (data as DbBookingRow[]) : [];
  return {
    ok: true,
    bookings: rows.map(mapBookingRow),
  };
}

/**
 * Verifies a single Booking ID + raw access token against its stored SHA-256 hash in Supabase.
 */
export async function verifyAndFetchStudentBooking(
  bookingId: string,
  rawToken: string
): Promise<{
  ok: boolean;
  booking?: BookingRecord;
  setupRequired?: boolean;
  error?: string;
}> {
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const trimmedId = bookingId.trim();
  const trimmedToken = rawToken.trim();
  if (!trimmedId || !isValidRawTokenFormat(trimmedToken)) {
    return {
      ok: false,
      error: 'Enter a valid Booking ID and private access code (from your confirmation link).',
    };
  }

  const tokenHash = await hashBookingAccessToken(trimmedToken);
  const { data, error } = await supabase.rpc('get_student_booking_by_token', {
    p_booking_id: trimmedId,
    p_access_token_hash: tokenHash,
  });

  if (error) {
    if (isMissingRpcError(error)) {
      return {
        ok: false,
        setupRequired: true,
        error: 'Secure booking lookup requires running supabase/booking_details_migration.sql once in Supabase.',
      };
    }
    return { ok: false, error: error.message || 'Could not verify booking link.' };
  }

  if (!data) {
    return {
      ok: false,
      error: 'No matching booking was found for that Booking ID and access token.',
    };
  }

  return {
    ok: true,
    booking: mapBookingRow(data as DbBookingRow),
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

export async function adminUpdateBookingInDb(params: {
  bookingId: string;
  status?: BookingStatus;
  adminNotes?: string;
  note?: string;
  reopenSlot?: boolean;
}): Promise<{
  ok: boolean;
  booking?: BookingRecord;
  setupRequired?: boolean;
  error?: string;
}> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const { data, error } = await supabase.rpc('admin_update_booking_atomic', {
    p_booking_id: params.bookingId,
    p_status: params.status ?? null,
    p_admin_notes: params.adminNotes ?? null,
    p_note: params.note ?? null,
    p_reopen_slot: Boolean(params.reopenSlot),
  });

  if (error) {
    if (isMissingRpcError(error)) {
      return {
        ok: false,
        setupRequired: true,
        error: 'Run supabase/booking_details_migration.sql once in Supabase to enable status updates, notes, and booking history.',
      };
    }
    return { ok: false, error: error.message || 'Could not update booking.' };
  }

  return {
    ok: true,
    booking: data ? mapBookingRow(data as DbBookingRow) : undefined,
  };
}

export async function adminRescheduleBookingInDb(params: {
  bookingId: string;
  newDate: string;
  newDateLabel: string;
  newSlotId: string;
  newPreferredSlot: string;
  newStartTime?: string;
  newEndTime?: string;
  note?: string;
}): Promise<{
  ok: boolean;
  booking?: BookingRecord;
  code?: 'SLOT_UNAVAILABLE' | 'SETUP_REQUIRED' | 'ERROR';
  error?: string;
}> {
  if (!supabase) return { ok: false, code: 'SETUP_REQUIRED', error: 'Supabase is not configured.' };

  const { data, error } = await supabase.rpc('admin_reschedule_booking_atomic', {
    p_booking_id: params.bookingId,
    p_new_date: params.newDate,
    p_new_date_label: params.newDateLabel,
    p_new_slot_id: params.newSlotId,
    p_new_preferred_slot: params.newPreferredSlot,
    p_new_start_time: params.newStartTime ?? null,
    p_new_end_time: params.newEndTime ?? null,
    p_note: params.note ?? null,
  });

  if (error) {
    if (error.message?.includes('SLOT_UNAVAILABLE')) {
      return {
        ok: false,
        code: 'SLOT_UNAVAILABLE',
        error: 'The selected time slot is already booked or unavailable. Choose another slot.',
      };
    }
    if (isMissingRpcError(error)) {
      return {
        ok: false,
        code: 'SETUP_REQUIRED',
        error: 'Run supabase/booking_details_migration.sql once in Supabase to enable atomic rescheduling.',
      };
    }
    return { ok: false, code: 'ERROR', error: error.message || 'Could not reschedule booking.' };
  }

  return {
    ok: true,
    booking: data ? mapBookingRow(data as DbBookingRow) : undefined,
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
