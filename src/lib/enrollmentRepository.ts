import { EnrollmentRecord, EnrollmentStatus, ServiceId } from '../types/seatSprint';
import { supabase } from './supabaseClient';

interface DbEnrollmentRow {
  id: string;
  full_name: string;
  email: string;
  whatsapp: string;
  preparation_stage: string;
  service_id: ServiceId;
  service_title: string;
  plan_variant: string;
  main_goal: string;
  status: EnrollmentStatus;
  admin_notes: string;
  source: string;
  created_at: string;
  updated_at: string;
}

function mapEnrollmentRow(row: DbEnrollmentRow): EnrollmentRecord {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    whatsapp: row.whatsapp,
    preparationStage: row.preparation_stage,
    serviceId: row.service_id,
    serviceTitle: row.service_title,
    planVariant: row.plan_variant ?? '',
    mainGoal: row.main_goal ?? '',
    status: row.status,
    adminNotes: row.admin_notes ?? '',
    source: row.source ?? 'website_free_enrollment',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isMissingEnrollmentsObject(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST205' ||
    error.code === 'PGRST202' ||
    error.code === '42P01' ||
    (error.message?.includes('Could not find the table') ?? false) ||
    (error.message?.includes('Could not find the function') ?? false)
  );
}

export interface SubmitEnrollmentInput {
  fullName: string;
  email: string;
  whatsapp: string;
  preparationStage: string;
  serviceId: ServiceId;
  serviceTitle: string;
  planVariant: string;
  mainGoal: string;
  honeypot?: string;
}

export type SubmitEnrollmentResult =
  | { ok: true; id: string; status: EnrollmentStatus; createdAt: string }
  | {
      ok: false;
      code: 'DUPLICATE' | 'RATE_LIMITED' | 'SETUP_REQUIRED' | 'ERROR';
      error: string;
    };

export async function submitEnrollmentToSupabase(
  input: SubmitEnrollmentInput
): Promise<SubmitEnrollmentResult> {
  if (!supabase) {
    return {
      ok: false,
      code: 'SETUP_REQUIRED',
      error: 'Database connection is not configured yet.',
    };
  }

  const { data, error } = await supabase.rpc('submit_enrollment_atomic', {
    p_full_name: input.fullName.trim(),
    p_email: input.email.trim(),
    p_whatsapp: input.whatsapp.trim(),
    p_preparation_stage: input.preparationStage.trim(),
    p_service_id: input.serviceId,
    p_service_title: input.serviceTitle.trim(),
    p_plan_variant: input.planVariant.trim(),
    p_main_goal: input.mainGoal.trim(),
    p_honeypot: input.honeypot ?? '',
  });

  if (error) {
    const msg = error.message ?? '';
    if (msg.includes('DUPLICATE_ENROLLMENT')) {
      return {
        ok: false,
        code: 'DUPLICATE',
        error:
          'You have already enrolled for this mentorship service recently. Please join our private Telegram channel — I will contact you on WhatsApp shortly.',
      };
    }
    if (msg.includes('RATE_LIMITED')) {
      return {
        ok: false,
        code: 'RATE_LIMITED',
        error: 'Too many submissions recently. Please wait a few minutes and try again.',
      };
    }
    if (isMissingEnrollmentsObject(error)) {
      return {
        ok: false,
        code: 'SETUP_REQUIRED',
        error:
          'The enrollments table is not set up in Supabase yet. Please run supabase/enrollments.sql in your Supabase SQL Editor.',
      };
    }
    if (error.code === '42501') {
      return {
        ok: false,
        code: 'SETUP_REQUIRED',
        error:
          'Permission denied in Supabase. Please re-run supabase/enrollments.sql in your Supabase SQL Editor.',
      };
    }
    return {
      ok: false,
      code: 'ERROR',
      error: msg.replace(/^[A-Z_]+:\s*/, '') || 'Unable to submit enrollment. Please try again.',
    };
  }

  const payload = data as { id: string; status: EnrollmentStatus; created_at: string };
  return {
    ok: true,
    id: payload.id,
    status: payload.status ?? 'New',
    createdAt: payload.created_at,
  };
}

export async function fetchAdminEnrollments(): Promise<{
  ok: boolean;
  enrollments: EnrollmentRecord[];
  setupRequired?: boolean;
  error?: string;
}> {
  if (!supabase) {
    return {
      ok: false,
      enrollments: [],
      setupRequired: true,
      error: 'Supabase is not configured.',
    };
  }

  const { data, error } = await supabase
    .from('enrollments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingEnrollmentsObject(error) || error.code === '42501') {
      return {
        ok: false,
        enrollments: [],
        setupRequired: true,
        error:
          'Run supabase/enrollments.sql once in your Supabase SQL Editor to enable Enrollment Management.',
      };
    }
    return { ok: false, enrollments: [], error: error.message };
  }

  return {
    ok: true,
    enrollments: ((data as DbEnrollmentRow[]) ?? []).map(mapEnrollmentRow),
  };
}

export async function updateEnrollmentInDb(
  id: string,
  updates: { status?: EnrollmentStatus; adminNotes?: string }
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const patch: { status?: EnrollmentStatus; admin_notes?: string } = {};
  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.adminNotes !== undefined) patch.admin_notes = updates.adminNotes;

  const { error } = await supabase.from('enrollments').update(patch).eq('id', id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteEnrollmentInDb(id: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('enrollments').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
