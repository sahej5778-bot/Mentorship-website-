import { BookingRecord, BookingStatus } from '../types/seatSprint';
import { parseBookingSlotDateTimes } from './googleCalendarApi';

export type BookingBucket = 'upcoming' | 'past' | 'cancelled';

export interface DerivedSessionTimes {
  sessionStartTime?: string;
  sessionEndTime?: string;
  sessionDurationMinutes?: number;
  sessionDurationLabel: string;
}

const IST_TIMEZONE = 'Asia/Kolkata';

function formatIstClock(isoString: string): string | undefined {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: IST_TIMEZONE,
  }).toUpperCase();
}

export function deriveSessionTimes(
  booking: Pick<
    BookingRecord,
    | 'serviceId'
    | 'serviceTitle'
    | 'planDetail'
    | 'appointmentDate'
    | 'preferredSlot'
    | 'sessionStartTime'
    | 'sessionEndTime'
    | 'sessionDurationMinutes'
  >
): DerivedSessionTimes {
  // Non-live-slot services
  if (!booking.appointmentDate || booking.preferredSlot === 'No live slot required') {
    const fallbackLabel =
      booking.serviceId === 'chat-7d'
        ? '7-day access'
        : booking.planDetail || 'Ongoing mentorship';
    return {
      sessionStartTime: booking.sessionStartTime,
      sessionEndTime: booking.sessionEndTime,
      sessionDurationMinutes: booking.sessionDurationMinutes,
      sessionDurationLabel: booking.sessionDurationMinutes
        ? `${booking.sessionDurationMinutes} min`
        : fallbackLabel,
    };
  }

  const parsed = parseBookingSlotDateTimes(booking);
  if (parsed) {
    const startMs = new Date(parsed.startDateTimeIso).getTime();
    const endMs = new Date(parsed.endDateTimeIso).getTime();
    const computedMinutes =
      endMs > startMs ? Math.round((endMs - startMs) / 60000) : undefined;
    const durationMinutes = booking.sessionDurationMinutes ?? computedMinutes;
    return {
      sessionStartTime: booking.sessionStartTime ?? formatIstClock(parsed.startDateTimeIso),
      sessionEndTime: booking.sessionEndTime ?? formatIstClock(parsed.endDateTimeIso),
      sessionDurationMinutes: durationMinutes,
      sessionDurationLabel: durationMinutes ? `${durationMinutes} min` : '60 min',
    };
  }

  // Fallback if slot label is custom text
  const parts = booking.preferredSlot
    .replace(/^(Morning|Afternoon|Evening)\s*:\s*/i, '')
    .split(/\s*[–—-]\s*/);
  const start = booking.sessionStartTime ?? (parts[0]?.trim() || undefined);
  const end = booking.sessionEndTime ?? (parts[1]?.trim() || undefined);
  const is30 =
    booking.serviceTitle.includes('30 Minute') || booking.planDetail.includes('30-Minute');
  const durationMinutes = booking.sessionDurationMinutes ?? (is30 ? 30 : 60);

  return {
    sessionStartTime: start,
    sessionEndTime: end,
    sessionDurationMinutes: durationMinutes,
    sessionDurationLabel: `${durationMinutes} min`,
  };
}

export function normalizeBookingStatus(raw: string | null | undefined): BookingStatus {
  switch (raw) {
    case 'Pending':
      return 'Pending';
    case 'Confirmed':
    case 'Confirmed Request':
      return 'Confirmed';
    case 'Completed':
      return 'Completed';
    case 'Cancelled':
      return 'Cancelled';
    case 'Rescheduled':
      return 'Rescheduled';
    default:
      return 'Pending';
  }
}

export function getBookingStatusBadgeClass(status: BookingStatus): string {
  switch (status) {
    case 'Confirmed':
      return 'bg-success-container text-on-success-container border border-success/20';
    case 'Completed':
      return 'bg-light-primary text-light-on-primary';
    case 'Cancelled':
      return 'bg-light-error-container text-light-on-error-container';
    case 'Rescheduled':
      return 'bg-light-secondary/15 text-light-primary border border-light-secondary/35';
    case 'Pending':
    default:
      return 'bg-light-surface-container text-light-primary border border-light-outline-variant';
  }
}

export function classifyBookingBucket(booking: BookingRecord): BookingBucket {
  if (booking.status === 'Cancelled') return 'cancelled';
  if (booking.status === 'Completed') return 'past';

  if (booking.appointmentDate) {
    const parsed = parseBookingSlotDateTimes(booking);
    if (parsed) {
      const endTime = new Date(parsed.endDateTimeIso).getTime();
      if (!Number.isNaN(endTime) && endTime < Date.now()) {
        return 'past';
      }
    }
  }
  return 'upcoming';
}

export function formatBookingTimestamp(isoString: string | undefined): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: IST_TIMEZONE,
  });
}

export function formatShortBookingId(id: string): string {
  if (!id) return '—';
  return id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}
