import { BookingRecord } from '../types/seatSprint';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const DEFAULT_TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET = '+05:30';

export interface GoogleCalendarEventItem {
  id: string;
  summary?: string;
  description?: string;
  htmlLink?: string;
  status?: string;
  start?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  extendedProperties?: {
    private?: Record<string, string>;
  };
}

export type CalendarApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; unauthorized?: boolean; error: string };

interface ParsedSlotTimes {
  startDateTimeIso: string; // RFC3339 with +05:30 offset
  endDateTimeIso: string;
  startUtcCompact: string; // YYYYMMDDTHHMMSSZ for calendar render link
  endUtcCompact: string;
}

function parse12HourTime(raw: string): { hours: number; minutes: number } | null {
  const match = raw.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3].toUpperCase();
  if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) return null;
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return { hours, minutes };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toUtcCompact(dateObj: Date): string {
  return (
    `${dateObj.getUTCFullYear()}` +
    `${pad2(dateObj.getUTCMonth() + 1)}` +
    `${pad2(dateObj.getUTCDate())}` +
    `T${pad2(dateObj.getUTCHours())}` +
    `${pad2(dateObj.getUTCMinutes())}` +
    `${pad2(dateObj.getUTCSeconds())}Z`
  );
}

/**
 * Converts a Seat Sprint booking date (YYYY-MM-DD) and slot label
 * (e.g. "Morning: 10:00 AM – 11:00 AM") into exact IST start/end timestamps.
 */
export function parseBookingSlotDateTimes(booking: Pick<
  BookingRecord,
  'appointmentDate' | 'preferredSlot' | 'serviceTitle' | 'planDetail'
>): ParsedSlotTimes | null {
  if (!booking.appointmentDate || !/^\d{4}-\d{2}-\d{2}$/.test(booking.appointmentDate)) {
    return null;
  }

  // Strip optional prefix like "Morning: " / "Afternoon: " / "Evening: "
  const cleanedSlot = booking.preferredSlot.replace(/^(Morning|Afternoon|Evening)\s*:\s*/i, '').trim();
  const parts = cleanedSlot.split(/\s*[–—-]\s*/);
  if (parts.length < 2) return null;

  const startParsed = parse12HourTime(parts[0]);
  const endParsed = parse12HourTime(parts[1]);
  if (!startParsed || !endParsed) return null;

  const [year, month, day] = booking.appointmentDate.split('-').map(Number);

  // Build exact IST (+05:30) timestamp strings
  const startIso = `${year}-${pad2(month)}-${pad2(day)}T${pad2(startParsed.hours)}:${pad2(startParsed.minutes)}:00${IST_OFFSET}`;
  const startDate = new Date(startIso);
  if (Number.isNaN(startDate.getTime())) return null;

  // Use 30-minute duration when booking is specifically a 30-minute 1:1 session
  const is30MinSession =
    booking.serviceTitle.includes('30 Minute') || booking.planDetail.includes('30-Minute');

  let endDate: Date;
  if (is30MinSession) {
    endDate = new Date(startDate.getTime() + 30 * 60 * 1000);
  } else {
    const rawEndIso = `${year}-${pad2(month)}-${pad2(day)}T${pad2(endParsed.hours)}:${pad2(endParsed.minutes)}:00${IST_OFFSET}`;
    endDate = new Date(rawEndIso);
    if (Number.isNaN(endDate.getTime()) || endDate.getTime() <= startDate.getTime()) {
      endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
    }
  }

  // Convert endDate back to IST wall-clock offset string for Google Calendar API
  const istEndMs = endDate.getTime() + 330 * 60 * 1000;
  const istEnd = new Date(istEndMs);
  const endIso =
    `${istEnd.getUTCFullYear()}-${pad2(istEnd.getUTCMonth() + 1)}-${pad2(istEnd.getUTCDate())}` +
    `T${pad2(istEnd.getUTCHours())}:${pad2(istEnd.getUTCMinutes())}:00${IST_OFFSET}`;

  return {
    startDateTimeIso: startIso,
    endDateTimeIso: endIso,
    startUtcCompact: toUtcCompact(startDate),
    endUtcCompact: toUtcCompact(endDate),
  };
}

export function buildBookingCalendarDescription(booking: BookingRecord): string {
  const lines = [
    `Seat Sprint NEET Mentorship Booking`,
    `Service: ${booking.serviceTitle}`,
    `Student: ${booking.studentName}`,
    `Preparation Stage: ${booking.stage}`,
    `Fee: ${booking.priceLabel}`,
  ];
  if (booking.email) lines.push(`Email: ${booking.email}`);
  if (booking.whatsapp) lines.push(`WhatsApp: ${booking.whatsapp}`);
  if (booking.testDetails) lines.push(`Test Details: ${booking.testDetails}`);
  if (booking.helpTopics && booking.helpTopics.length > 0) {
    lines.push(`Focus Areas: ${booking.helpTopics.join(', ')}`);
  }
  if (booking.goal) lines.push(`Notes: ${booking.goal}`);
  return lines.join('\n');
}

/**
 * Generates a real Google Calendar "Add Event" link for students (or mentors)
 * without requiring API tokens.
 */
export function buildStudentAddToCalendarUrl(booking: BookingRecord): string | null {
  const times = parseBookingSlotDateTimes(booking);
  if (!times) return null;

  const title = `Seat Sprint: ${booking.serviceTitle}`;
  const details = [
    `Mentor: Sahej Chhabra (Seat Sprint NEET Mentorship)`,
    `Plan: ${booking.serviceTitle} (${booking.priceLabel})`,
    booking.testDetails ? `Test Details: ${booking.testDetails}` : '',
    booking.goal ? `Notes: ${booking.goal}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${times.startUtcCompact}/${times.endUtcCompact}`,
    details,
    ctz: DEFAULT_TIMEZONE,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildMentorEventPayload(booking: BookingRecord) {
  const times = parseBookingSlotDateTimes(booking);
  if (!times) return null;

  return {
    summary: `Seat Sprint: ${booking.serviceTitle} — ${booking.studentName}`,
    description: buildBookingCalendarDescription(booking),
    start: {
      dateTime: times.startDateTimeIso,
      timeZone: DEFAULT_TIMEZONE,
    },
    end: {
      dateTime: times.endDateTimeIso,
      timeZone: DEFAULT_TIMEZONE,
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 30 },
        { method: 'popup', minutes: 10 },
      ],
    },
    extendedProperties: {
      private: {
        seatSprintBookingId: booking.id,
      },
    },
  };
}

export async function listUpcomingCalendarEvents(
  accessToken: string,
  maxResults = 40
): Promise<CalendarApiResult<GoogleCalendarEventItem[]>> {
  const nowIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const params = new URLSearchParams({
    timeMin: nowIso,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: String(maxResults),
  });

  const res = await fetch(`${CALENDAR_API_BASE}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    return {
      ok: false,
      unauthorized: true,
      error: 'Your Google Calendar session expired. Please sign in again.',
    };
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    return {
      ok: false,
      error: body?.error?.message ?? `Failed to load Google Calendar events (${res.status}).`,
    };
  }

  const data = (await res.json()) as { items?: GoogleCalendarEventItem[] };
  return {
    ok: true,
    data: (data.items ?? []).filter((item) => item.status !== 'cancelled'),
  };
}

export async function createCalendarEventForBooking(
  accessToken: string,
  booking: BookingRecord
): Promise<CalendarApiResult<GoogleCalendarEventItem>> {
  const payload = buildMentorEventPayload(booking);
  if (!payload) {
    return {
      ok: false,
      error: 'This booking does not have a live appointment date and time slot.',
    };
  }

  const res = await fetch(CALENDAR_API_BASE, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    return {
      ok: false,
      unauthorized: true,
      error: 'Your Google Calendar session expired. Please sign in again.',
    };
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    return {
      ok: false,
      error: body?.error?.message ?? `Could not create calendar event (${res.status}).`,
    };
  }

  const created = (await res.json()) as GoogleCalendarEventItem;
  return { ok: true, data: created };
}

export async function deleteCalendarEventById(
  accessToken: string,
  eventId: string
): Promise<CalendarApiResult<boolean>> {
  const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    return {
      ok: false,
      unauthorized: true,
      error: 'Your Google Calendar session expired. Please sign in again.',
    };
  }

  if (!res.ok && res.status !== 404 && res.status !== 410) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    return {
      ok: false,
      error: body?.error?.message ?? `Could not delete calendar event (${res.status}).`,
    };
  }

  return { ok: true, data: true };
}

export function formatCalendarEventTime(event: GoogleCalendarEventItem): string {
  const startRaw = event.start?.dateTime ?? event.start?.date;
  if (!startRaw) return 'Scheduled';

  if (event.start?.date && !event.start?.dateTime) {
    const allDay = new Date(`${event.start.date}T00:00:00`);
    return `${allDay.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · All day`;
  }

  const startDate = new Date(startRaw);
  const datePart = startDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: DEFAULT_TIMEZONE,
  });
  const startTime = startDate.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: DEFAULT_TIMEZONE,
  });

  if (!event.end?.dateTime) {
    return `${datePart} · ${startTime}`;
  }

  const endDate = new Date(event.end.dateTime);
  const endTime = endDate.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: DEFAULT_TIMEZONE,
  });

  return `${datePart} · ${startTime} – ${endTime}`;
}
