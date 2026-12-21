import { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  MessageCircle,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { formatInr } from '../data/pricingConfig';
import {
  formatSlotDisplay,
  getEffectiveSlotStatus,
  getUpcomingDates,
} from '../data/slotConfig';
import {
  deriveSessionTimes,
  formatBookingTimestamp,
  formatShortBookingId,
  getBookingStatusBadgeClass,
} from '../lib/bookingTime';
import {
  BOOKING_STATUSES,
  BookingRecord,
  BookingStatus,
  SlotOverridesMap,
  TimeSlotDefinition,
} from '../types/seatSprint';

interface BookingsAdminPanelProps {
  bookings: BookingRecord[];
  bookingsError?: string | null;
  isLoading?: boolean;
  timeSlots: TimeSlotDefinition[];
  slotOverrides: SlotOverridesMap;
  onRefresh: () => void;
  onUpdateStatus: (
    bookingId: string,
    status: BookingStatus,
    reopenSlot?: boolean,
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveNotes: (
    bookingId: string,
    adminNotes: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onReschedule: (params: {
    booking: BookingRecord;
    newDate: string;
    newDateLabel: string;
    newSlot: TimeSlotDefinition;
    note?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onDeleteBooking: (bookingId: string, reopenSlot: boolean) => void;
}

export function BookingsAdminPanel({
  bookings,
  bookingsError,
  isLoading,
  timeSlots,
  slotOverrides,
  onRefresh,
  onUpdateStatus,
  onSaveNotes,
  onReschedule,
  onDeleteBooking,
}: BookingsAdminPanelProps) {
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);

  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});
  const [cancelPromptId, setCancelPromptId] = useState<string | null>(null);

  // Reschedule inline panel state
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDateIso, setRescheduleDateIso] = useState<string>(upcomingDates[0]?.iso ?? '');
  const [rescheduleSlotId, setRescheduleSlotId] = useState<string>('');
  const [rescheduleNote, setRescheduleNote] = useState<string>('');

  const statusCounts = useMemo(() => {
    const counts: Record<'All' | BookingStatus, number> = {
      All: bookings.length,
      Pending: 0,
      Confirmed: 0,
      Completed: 0,
      Cancelled: 0,
      Rescheduled: 0,
    };
    for (const b of bookings) {
      counts[b.status] += 1;
    }
    return counts;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.studentName.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.serviceTitle.toLowerCase().includes(q) ||
        (b.email?.toLowerCase().includes(q) ?? false) ||
        (b.whatsapp?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [bookings, statusFilter, searchQuery]);

  const handleCopyId = (id: string) => {
    void navigator.clipboard?.writeText(id);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
  };

  const handleStatusAction = async (
    bookingId: string,
    status: BookingStatus,
    reopenSlot = false
  ) => {
    setBusyId(bookingId);
    setPanelError(null);
    try {
      const res = await onUpdateStatus(bookingId, status, reopenSlot);
      if (!res.ok) {
        setPanelError(res.error ?? 'Could not update booking status.');
      } else {
        setCancelPromptId(null);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNote = async (booking: BookingRecord) => {
    const draft = noteDrafts[booking.id] ?? booking.adminNotes ?? '';
    setBusyId(booking.id);
    setPanelError(null);
    try {
      const res = await onSaveNotes(booking.id, draft);
      if (!res.ok) {
        setPanelError(res.error ?? 'Could not save admin note.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const openReschedule = (booking: BookingRecord) => {
    if (rescheduleId === booking.id) {
      setRescheduleId(null);
      return;
    }
    setRescheduleId(booking.id);
    setRescheduleDateIso(
      booking.appointmentDate && upcomingDates.some((d) => d.iso === booking.appointmentDate)
        ? booking.appointmentDate
        : (upcomingDates[0]?.iso ?? '')
    );
    setRescheduleSlotId('');
    setRescheduleNote('');
    setPanelError(null);
  };

  const submitReschedule = async (booking: BookingRecord) => {
    const slotObj = timeSlots.find((s) => s.id === rescheduleSlotId);
    const dateObj = upcomingDates.find((d) => d.iso === rescheduleDateIso);
    if (!slotObj || !dateObj) {
      setPanelError('Choose both a date and an available time slot to reschedule.');
      return;
    }

    setBusyId(booking.id);
    setPanelError(null);
    try {
      const res = await onReschedule({
        booking,
        newDate: dateObj.iso,
        newDateLabel: dateObj.fullLabel,
        newSlot: slotObj,
        note: rescheduleNote.trim() || undefined,
      });
      if (!res.ok) {
        setPanelError(res.error ?? 'Could not reschedule booking.');
        return;
      }
      setRescheduleId(null);
      setRescheduleSlotId('');
      setRescheduleNote('');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      {/* Search + Refresh */}
      <div className="flex flex-col sm:flex-row gap-gutter-sm">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student, Booking ID, service, email, or WhatsApp"
            className="w-full pl-9 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
          />
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant bg-light-surface text-light-primary font-label text-label-sm hover:bg-light-surface-container-low cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Status Filter Strip */}
      <div className="flex flex-wrap gap-1.5">
        {(['All', ...BOOKING_STATUSES] as const).map((status) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-gutter-sm py-1 rounded-full border font-label text-[12px] transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-light-primary border-light-primary text-light-on-primary'
                  : 'bg-light-surface border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
              }`}
            >
              {status} ({statusCounts[status]})
            </button>
          );
        })}
      </div>

      {(bookingsError || panelError) && (
        <div
          role="alert"
          className="p-gutter-sm px-gutter-md rounded-md bg-light-error-container text-light-on-error-container font-body text-body-sm"
        >
          {panelError ?? bookingsError}
        </div>
      )}

      {isLoading && bookings.length === 0 ? (
        <div className="p-gutter-xl rounded-lg border border-dashed border-light-outline-variant text-center font-body text-body-sm text-light-on-surface-variant">
          Loading bookings from database…
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="p-gutter-xl rounded-lg border border-dashed border-light-outline-variant text-center font-body text-body-sm text-light-on-surface-variant">
          {bookings.length === 0
            ? 'No mentorship bookings have been submitted yet.'
            : 'No bookings match the current filter or search.'}
        </div>
      ) : (
        <ul className="flex flex-col gap-gutter-md">
          {filteredBookings.map((booking) => {
            const isBusy = busyId === booking.id;
            const derived = deriveSessionTimes(booking);
            const noteValue = noteDrafts[booking.id] ?? booking.adminNotes ?? '';
            const historyOpen = Boolean(expandedHistoryIds[booking.id]);
            const waDigits = booking.whatsapp?.replace(/\D/g, '') ?? '';
            const waUrl =
              waDigits.length >= 8
                ? `https://wa.me/${waDigits.length === 10 ? `91${waDigits}` : waDigits}`
                : null;

            return (
              <li
                key={booking.id}
                className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm"
              >
                {/* Top Header */}
                <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-title text-title-md text-light-primary">
                        {booking.serviceTitle}
                      </p>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full font-label text-[11px] whitespace-nowrap ${getBookingStatusBadgeClass(
                          booking.status
                        )}`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                      {booking.studentName} · {booking.stage} ·{' '}
                      <span className="font-mono text-light-primary font-semibold tabular-nums">
                        {booking.amountInr !== undefined
                          ? formatInr(booking.amountInr)
                          : booking.priceLabel}
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <button
                        type="button"
                        onClick={() => handleCopyId(booking.id)}
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                        title="Copy full Booking ID"
                      >
                        <span>ID: {formatShortBookingId(booking.id)}</span>
                        {copiedId === booking.id ? (
                          <Check className="w-3 h-3 text-success" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3" aria-hidden="true" />
                        )}
                      </button>
                      <span className="font-body text-[11px] text-light-outline">
                        Created {formatBookingTimestamp(booking.createdAt)}
                      </span>
                      {booking.updatedAt && booking.updatedAt !== booking.createdAt && (
                        <span className="font-body text-[11px] text-light-outline">
                          · Updated {formatBookingTimestamp(booking.updatedAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-success/30 bg-success-container text-on-success-container font-label text-[12px] hover:opacity-90 shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>

                {/* Session & Contact Info */}
                <div className="p-gutter-sm px-gutter-md rounded-md bg-light-surface border border-light-outline-variant flex flex-col gap-1 text-body-sm font-body">
                  <p className="text-light-primary">
                    <span className="font-semibold">Session:</span>{' '}
                    {booking.appointmentDateLabel
                      ? `${booking.appointmentDateLabel} · ${derived.sessionStartTime ?? booking.preferredSlot}${
                          derived.sessionEndTime ? ` – ${derived.sessionEndTime}` : ''
                        } (${derived.sessionDurationLabel})`
                      : `${booking.preferredSlot} (${derived.sessionDurationLabel})`}
                  </p>
                  {(booking.email || booking.whatsapp || booking.contact) && (
                    <p className="text-light-on-surface-variant">
                      {[
                        booking.email,
                        booking.whatsapp,
                        !booking.email && !booking.whatsapp ? booking.contact : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  {booking.testDetails && (
                    <p className="text-light-primary">
                      <span className="font-semibold">Test:</span> {booking.testDetails}
                    </p>
                  )}
                  {booking.goal && (
                    <p className="text-light-on-surface-variant">
                      <span className="font-semibold text-light-primary">Goal:</span> {booking.goal}
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {booking.status !== 'Confirmed' && booking.status !== 'Completed' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleStatusAction(booking.id, 'Confirmed')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-success text-white font-label text-[12px] hover:opacity-90 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Confirm</span>
                    </button>
                  )}
                  {booking.status !== 'Completed' && booking.status !== 'Cancelled' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleStatusAction(booking.id, 'Completed')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-[12px] hover:bg-light-secondary cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mark Completed</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openReschedule(booking)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-light-secondary/50 bg-light-surface text-light-primary font-label text-[12px] hover:bg-light-secondary/10 cursor-pointer disabled:opacity-50"
                  >
                    <CalendarClock className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                    <span>{rescheduleId === booking.id ? 'Close Reschedule' : 'Reschedule'}</span>
                  </button>
                  {booking.status !== 'Cancelled' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        setCancelPromptId((curr) => (curr === booking.id ? null : booking.id))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-light-error/40 bg-light-surface text-light-error font-label text-[12px] hover:bg-light-error-container cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cancel</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedHistoryIds((prev) => ({
                        ...prev,
                        [booking.id]: !prev[booking.id],
                      }))
                    }
                    className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-sm font-label text-[12px] text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>History ({booking.statusHistory?.length ?? 0})</span>
                    {historyOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Inline Cancel Options */}
                {cancelPromptId === booking.id && (
                  <div className="p-gutter-sm px-gutter-md rounded-md bg-light-error-container/60 border border-light-error/25 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-body text-[12px] text-light-on-error-container">
                      {booking.slotId
                        ? 'Cancel this booking and optionally reopen the time slot:'
                        : 'Mark this booking as Cancelled?'}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {booking.slotId && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusAction(booking.id, 'Cancelled', true)}
                          className="px-2.5 py-1 rounded-sm bg-light-error text-white font-label text-[12px] cursor-pointer disabled:opacity-50"
                        >
                          Cancel &amp; Reopen Slot
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStatusAction(booking.id, 'Cancelled', false)}
                        className="px-2.5 py-1 rounded-sm border border-light-error text-light-error bg-light-surface font-label text-[12px] cursor-pointer disabled:opacity-50"
                      >
                        Cancel Only
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancelPromptId(null)}
                        className="px-2 py-1 rounded-sm font-label text-[12px] text-light-primary cursor-pointer"
                      >
                        Keep
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Reschedule Panel */}
                {rescheduleId === booking.id && (
                  <div className="p-gutter-md rounded-md bg-light-surface border border-light-secondary/40 flex flex-col gap-gutter-sm">
                    <p className="font-label text-label-sm text-light-primary">
                      Select New Date &amp; Available Time Slot
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                      <select
                        value={rescheduleDateIso}
                        onChange={(e) => {
                          setRescheduleDateIso(e.target.value);
                          setRescheduleSlotId('');
                        }}
                        aria-label="New appointment date"
                        className="px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-primary"
                      >
                        {upcomingDates.map((d) => (
                          <option key={d.iso} value={d.iso}>
                            {d.fullLabel}
                          </option>
                        ))}
                      </select>
                      <select
                        value={rescheduleSlotId}
                        onChange={(e) => setRescheduleSlotId(e.target.value)}
                        aria-label="New time slot"
                        className="px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-primary"
                      >
                        <option value="">Choose available slot…</option>
                        {timeSlots.map((slot) => {
                          const slotStatus = getEffectiveSlotStatus(
                            slot,
                            rescheduleDateIso,
                            slotOverrides
                          );
                          const isSameSlot =
                            booking.appointmentDate === rescheduleDateIso &&
                            booking.slotId === slot.id &&
                            booking.status !== 'Cancelled';
                          const disabled = slotStatus !== 'available' && !isSameSlot;
                          return (
                            <option key={slot.id} value={slot.id} disabled={disabled}>
                              {formatSlotDisplay(slot)}
                              {isSameSlot
                                ? ' (Current)'
                                : slotStatus !== 'available'
                                  ? ` (${slotStatus})`
                                  : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={rescheduleNote}
                      onChange={(e) => setRescheduleNote(e.target.value)}
                      placeholder="Optional note for student (e.g., moved per WhatsApp request)"
                      className="px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-primary"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy || !rescheduleSlotId}
                        onClick={() => void submitReschedule(booking)}
                        className="px-gutter-md py-1.5 rounded-md bg-light-primary text-light-on-primary font-label text-[12px] hover:bg-light-secondary cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? 'Saving…' : 'Confirm Reschedule'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRescheduleId(null)}
                        className="px-gutter-sm py-1.5 rounded-md border border-light-outline-variant font-label text-[12px] text-light-primary cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}

                {/* Admin Notes (Visible to Student in My Bookings) */}
                <div className="pt-gutter-xs border-t border-light-outline-variant flex flex-col gap-1.5">
                  <label
                    htmlFor={`admin-note-${booking.id}`}
                    className="font-label text-[11px] text-light-on-surface-variant"
                  >
                    Instructions / Notes for Student (visible in My Bookings)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-1.5">
                    <textarea
                      id={`admin-note-${booking.id}`}
                      rows={2}
                      value={noteValue}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [booking.id]: e.target.value }))
                      }
                      placeholder="Add Google Meet link, test PDF instructions, or session reminders…"
                      className="flex-1 px-gutter-sm py-1.5 rounded-md bg-light-surface border border-light-outline-variant font-body text-[12px] text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                    />
                    <div className="flex sm:flex-col justify-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSaveNote(booking)}
                        className="px-gutter-md py-1.5 rounded-md bg-light-primary text-light-on-primary font-label text-[12px] hover:bg-light-secondary cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        Save Note
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBooking(booking.id, Boolean(booking.slotId))}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md text-light-error hover:bg-light-error-container font-label text-[11px] cursor-pointer"
                        title="Permanently delete record"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Booking History */}
                {historyOpen && (
                  <div className="p-gutter-sm px-gutter-md rounded-md bg-light-surface border border-light-outline-variant flex flex-col gap-2">
                    <span className="font-label text-[11px] text-light-primary uppercase tracking-wide">
                      Booking History &amp; Timestamps
                    </span>
                    {booking.statusHistory && booking.statusHistory.length > 0 ? (
                      <ol className="flex flex-col gap-2 border-l-2 border-light-outline-variant pl-3 ml-1">
                        {[...booking.statusHistory].reverse().map((entry, idx) => (
                          <li key={`${entry.changedAt}-${idx}`} className="flex flex-col gap-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center px-1.5 py-0.5 rounded-full font-label text-[10px] ${getBookingStatusBadgeClass(
                                  entry.status
                                )}`}
                              >
                                {entry.status}
                              </span>
                              <span className="font-mono text-[10px] text-light-on-surface-variant tabular-nums">
                                {formatBookingTimestamp(entry.changedAt)}
                              </span>
                              <span className="font-body text-[10px] text-light-outline">
                                by {entry.changedBy}
                              </span>
                            </div>
                            {entry.note && (
                              <p className="font-body text-[12px] text-light-primary">
                                {entry.note}
                              </p>
                            )}
                            {entry.previousDate && entry.newDate && (
                              <p className="font-mono text-[11px] text-light-on-surface-variant">
                                {entry.previousDate} ({entry.previousSlot}) → {entry.newDate} (
                                {entry.newSlot})
                              </p>
                            )}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="font-body text-[12px] text-light-on-surface-variant">
                        No status changes logged yet.
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
