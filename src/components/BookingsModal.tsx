import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock,
  Copy,
  History,
  Link2,
  Loader2,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { formatInr } from '../data/pricingConfig';
import {
  classifyBookingBucket,
  deriveSessionTimes,
  formatBookingTimestamp,
  formatShortBookingId,
  getBookingStatusBadgeClass,
} from '../lib/bookingTime';
import {
  buildPrivateBookingLink,
  parseBookingLinkParams,
  readStoredBookingTokens,
} from '../lib/bookingTokens';
import { buildStudentAddToCalendarUrl } from '../lib/googleCalendarApi';
import { BookingRecord } from '../types/seatSprint';

interface BookingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookings: BookingRecord[];
  initialBookingId?: string | null;
  isRefreshing: boolean;
  refreshNotice?: string | null;
  onRefresh: () => void;
  onRetrieveBooking: (
    bookingId: string,
    rawToken: string
  ) => Promise<{ ok: boolean; booking?: BookingRecord; error?: string }>;
  onDeleteBooking: (id: string) => void;
}

type BookingsTab = 'upcoming' | 'past' | 'cancelled' | 'retrieve';

export function BookingsModal({
  isOpen,
  onClose,
  bookings,
  initialBookingId,
  isRefreshing,
  refreshNotice,
  onRefresh,
  onRetrieveBooking,
  onDeleteBooking,
}: BookingsModalProps) {
  const [activeTab, setActiveTab] = useState<BookingsTab>('upcoming');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Retrieve tab state
  const [linkInput, setLinkInput] = useState('');
  const [manualId, setManualId] = useState('');
  const [manualToken, setManualToken] = useState('');
  const [retrieveLoading, setRetrieveLoading] = useState(false);
  const [retrieveError, setRetrieveError] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setIsClosing(false);
    if (initialBookingId) {
      setSelectedBookingId(initialBookingId);
    } else {
      setSelectedBookingId(null);
    }
    setRetrieveError(null);
  }, [isOpen, initialBookingId]);

  const handleRequestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 170);
  };

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedBookingId) {
          setSelectedBookingId(null);
        } else {
          setIsClosing(true);
          window.setTimeout(() => {
            setIsClosing(false);
            onClose();
          }, 170);
        }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose, selectedBookingId]);

  const grouped = useMemo(() => {
    const upcoming: BookingRecord[] = [];
    const past: BookingRecord[] = [];
    const cancelled: BookingRecord[] = [];

    for (const b of bookings) {
      const bucket = classifyBookingBucket(b);
      if (bucket === 'upcoming') upcoming.push(b);
      else if (bucket === 'past') past.push(b);
      else cancelled.push(b);
    }

    return { upcoming, past, cancelled };
  }, [bookings]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) ?? null,
    [bookings, selectedBookingId]
  );

  const tokenMap = useMemo(() => (isOpen ? readStoredBookingTokens() : {}), [isOpen, bookings]);

  if (!isOpen) return null;

  const handleCopy = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2200);
  };

  const handleRetrieveSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (retrieveLoading) return;
    setRetrieveError(null);

    let bookingId = manualId.trim();
    let rawToken = manualToken.trim();

    if (linkInput.trim()) {
      try {
        const parsedUrl = new URL(linkInput.trim());
        const fromParams = parseBookingLinkParams(parsedUrl.search);
        if (fromParams) {
          bookingId = fromParams.bookingId;
          rawToken = fromParams.token;
        }
      } catch {
        // Handle query string without origin
        const maybeQuery = linkInput.includes('?') ? linkInput.slice(linkInput.indexOf('?')) : linkInput;
        const fromParams = parseBookingLinkParams(maybeQuery);
        if (fromParams) {
          bookingId = fromParams.bookingId;
          rawToken = fromParams.token;
        }
      }
    }

    if (!bookingId || !rawToken) {
      setRetrieveError(
        'Paste your private confirmation link, or enter both your Booking ID and access token.'
      );
      return;
    }

    setRetrieveLoading(true);
    try {
      const res = await onRetrieveBooking(bookingId, rawToken);
      if (!res.ok || !res.booking) {
        setRetrieveError(
          res.error ?? 'Could not verify that booking. Check your Booking ID and access token.'
        );
        return;
      }
      setLinkInput('');
      setManualId('');
      setManualToken('');
      setSelectedBookingId(res.booking.id);
      const bucket = classifyBookingBucket(res.booking);
      setActiveTab(bucket);
    } finally {
      setRetrieveLoading(false);
    }
  };

  const visibleList =
    activeTab === 'upcoming'
      ? grouped.upcoming
      : activeTab === 'past'
        ? grouped.past
        : grouped.cancelled;

  const selectedDerived = selectedBooking ? deriveSessionTimes(selectedBooking) : null;
  const selectedPrivateLink =
    selectedBooking && tokenMap[selectedBooking.id]
      ? buildPrivateBookingLink(selectedBooking.id, tokenMap[selectedBooking.id])
      : null;
  const selectedCalendarUrl = selectedBooking
    ? buildStudentAddToCalendarUrl(selectedBooking)
    : null;

  return (
    <div
      className={`${
        isClosing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop'
      } fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-gutter-md bg-light-primary/65 backdrop-blur-[2px]`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookings-modal-title"
      onClick={handleRequestClose}
    >
      <div
        className={`${
          isClosing ? 'animate-modal-panel-out' : 'animate-modal-panel'
        } w-full sm:max-w-2xl max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-xl bg-light-surface border border-light-outline-variant shadow-[var(--shadow-flagship)] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md bg-light-primary text-light-on-primary">
          <div className="flex items-center gap-gutter-sm min-w-0">
            {selectedBooking && (
              <button
                type="button"
                aria-label="Back to bookings list"
                onClick={() => setSelectedBookingId(null)}
                className="w-8 h-8 rounded-md border border-light-secondary text-light-on-primary flex items-center justify-center hover:bg-light-secondary transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <div className="min-w-0">
              <h2
                id="bookings-modal-title"
                className="font-headline text-title-lg sm:text-headline-md text-light-on-primary truncate"
              >
                {selectedBooking ? 'Booking Details' : 'My Bookings'}
              </h2>
              <p className="font-body text-body-sm text-light-primary-container truncate">
                {selectedBooking
                  ? `ID: ${formatShortBookingId(selectedBooking.id)}`
                  : 'View session details, live status updates, and mentor notes.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-xs shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-md border border-light-secondary text-light-on-primary font-label text-[12px] hover:bg-light-secondary transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{isRefreshing ? 'Refreshing…' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              aria-label="Close My Bookings"
              onClick={handleRequestClose}
              className="w-9 h-9 rounded-md border border-light-secondary text-light-on-primary flex items-center justify-center hover:bg-light-secondary active:scale-95 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Status notice */}
        {refreshNotice && (
          <div className="shrink-0 px-gutter-lg py-2 bg-light-surface-container border-b border-light-outline-variant font-body text-[12px] text-light-primary">
            {refreshNotice}
          </div>
        )}

        {/* List View Tabs */}
        {!selectedBooking && (
          <div className="shrink-0 px-gutter-lg pt-gutter-md pb-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
              {(
                [
                  { id: 'upcoming', label: `Upcoming (${grouped.upcoming.length})` },
                  { id: 'past', label: `Past (${grouped.past.length})` },
                  { id: 'cancelled', label: `Cancelled (${grouped.cancelled.length})` },
                  { id: 'retrieve', label: 'Retrieve Booking' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 px-gutter-sm py-gutter-xs rounded-md font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
          {/* FULL BOOKING DETAILS VIEW */}
          {selectedBooking && selectedDerived ? (
            <div className="flex flex-col gap-gutter-md">
              {/* Summary banner */}
              <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-[11px] text-light-secondary uppercase tracking-wide">
                    Selected Service
                  </span>
                  <h3 className="font-headline text-title-lg text-light-primary">
                    {selectedBooking.serviceTitle}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {selectedBooking.planDetail} ·{' '}
                    <span className="font-mono text-light-primary font-semibold tabular-nums">
                      {selectedBooking.amountInr !== undefined
                        ? formatInr(selectedBooking.amountInr)
                        : selectedBooking.priceLabel}
                    </span>
                  </p>
                </div>
                <span
                  className={`self-start inline-flex items-center px-gutter-sm py-1 rounded-full font-label text-label-sm whitespace-nowrap ${getBookingStatusBadgeClass(
                    selectedBooking.status
                  )}`}
                >
                  {selectedBooking.status}
                </span>
              </div>

              {/* Structured Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <DetailField label="Student Name" value={selectedBooking.studentName} />
                <div className="p-gutter-sm px-gutter-md rounded-md bg-light-surface border border-light-outline-variant flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block font-label text-[11px] text-light-on-surface-variant">
                      Booking ID
                    </span>
                    <span className="block font-mono text-[12px] text-light-primary break-all">
                      {selectedBooking.id}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('detail-id', selectedBooking.id)}
                    className="p-1.5 rounded-sm border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low cursor-pointer shrink-0"
                    aria-label="Copy Booking ID"
                  >
                    {copiedKey === 'detail-id' ? (
                      <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <DetailField
                  label="Session Date"
                  value={
                    selectedBooking.appointmentDateLabel ??
                    selectedBooking.appointmentDate ??
                    'Flexible (no live slot)'
                  }
                />
                <DetailField
                  label="Session Duration"
                  value={selectedDerived.sessionDurationLabel}
                />
                <DetailField
                  label="Session Start Time"
                  value={selectedDerived.sessionStartTime ?? 'Not scheduled'}
                />
                <DetailField
                  label="Session End Time"
                  value={selectedDerived.sessionEndTime ?? 'Not scheduled'}
                />
                <DetailField
                  label="Booking Created"
                  value={formatBookingTimestamp(selectedBooking.createdAt)}
                />
                <DetailField
                  label="Last Updated"
                  value={formatBookingTimestamp(
                    selectedBooking.updatedAt ?? selectedBooking.createdAt
                  )}
                />
              </div>

              {/* Admin Notes / Instructions */}
              <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-secondary/35 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 font-label text-label-sm text-light-primary">
                  <MessageSquareText className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                  <span>Instructions &amp; Notes from Mentor</span>
                </div>
                {selectedBooking.adminNotes && selectedBooking.adminNotes.trim() ? (
                  <p className="font-body text-body-sm text-light-primary whitespace-pre-wrap leading-relaxed">
                    {selectedBooking.adminNotes}
                  </p>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    No additional instructions added yet. Use Refresh after mentor updates to see
                    meeting links or prep notes here.
                  </p>
                )}
              </div>

              {/* Student submitted notes */}
              {(selectedBooking.testDetails ||
                (selectedBooking.helpTopics && selectedBooking.helpTopics.length > 0) ||
                selectedBooking.goal) && (
                <div className="p-gutter-md rounded-lg bg-light-surface border border-light-outline-variant flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-light-primary">
                    Your Submitted Details
                  </span>
                  {selectedBooking.stage && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Stage: <span className="text-light-primary">{selectedBooking.stage}</span>
                    </p>
                  )}
                  {selectedBooking.testDetails && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Test Details:{' '}
                      <span className="text-light-primary">{selectedBooking.testDetails}</span>
                    </p>
                  )}
                  {selectedBooking.helpTopics && selectedBooking.helpTopics.length > 0 && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Focus Areas:{' '}
                      <span className="text-light-primary">
                        {selectedBooking.helpTopics.join(', ')}
                      </span>
                    </p>
                  )}
                  {selectedBooking.goal && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Goal / Notes:{' '}
                      <span className="text-light-primary">{selectedBooking.goal}</span>
                    </p>
                  )}
                </div>
              )}

              {/* Status History Timeline */}
              {selectedBooking.statusHistory && selectedBooking.statusHistory.length > 0 && (
                <div className="p-gutter-md rounded-lg bg-light-surface border border-light-outline-variant flex flex-col gap-gutter-sm">
                  <div className="flex items-center gap-1.5 font-label text-label-sm text-light-primary">
                    <History className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                    <span>Booking History</span>
                  </div>
                  <ol className="flex flex-col gap-2.5 border-l-2 border-light-outline-variant pl-3.5 ml-1.5">
                    {[...selectedBooking.statusHistory].reverse().map((entry, idx) => (
                      <li key={`${entry.changedAt}-${idx}`} className="flex flex-col gap-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full font-label text-[11px] ${getBookingStatusBadgeClass(
                              entry.status
                            )}`}
                          >
                            {entry.status}
                          </span>
                          <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                            {formatBookingTimestamp(entry.changedAt)}
                          </span>
                        </div>
                        {entry.note && (
                          <p className="font-body text-[12px] text-light-primary">{entry.note}</p>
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
                </div>
              )}

              {/* Actions */}
              <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  {selectedPrivateLink && (
                    <button
                      type="button"
                      onClick={() => handleCopy('detail-link', selectedPrivateLink)}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-md border border-light-secondary/40 text-light-primary font-label text-label-sm hover:bg-light-secondary/10 cursor-pointer"
                    >
                      {copiedKey === 'detail-link' ? (
                        <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                      )}
                      <span>
                        {copiedKey === 'detail-link' ? 'Link Copied' : 'Copy Private Link'}
                      </span>
                    </button>
                  )}
                  {selectedCalendarUrl && selectedBooking.status !== 'Cancelled' && (
                    <a
                      href={selectedCalendarUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-md bg-light-secondary text-light-on-secondary font-label text-label-sm hover:bg-light-primary transition-colors"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add to Calendar</span>
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onDeleteBooking(selectedBooking.id);
                    setSelectedBookingId(null);
                  }}
                  className="inline-flex items-center gap-1 text-light-error hover:underline font-label text-label-sm cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Remove from Device</span>
                </button>
              </div>
            </div>
          ) : activeTab === 'retrieve' ? (
            /* RETRIEVE BOOKING TAB (Token-Verified Only — Never by Email/Phone alone) */
            <form onSubmit={handleRetrieveSubmit} className="flex flex-col gap-gutter-md">
              <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-start gap-gutter-sm">
                <ShieldCheck className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
                <div className="font-body text-body-sm text-light-on-surface-variant leading-relaxed">
                  <span className="font-semibold text-light-primary">
                    Privacy-Protected Booking Lookup.
                  </span>{' '}
                  To protect student privacy, bookings cannot be viewed with just an email address
                  or phone number. Paste your private confirmation link or enter your Booking ID
                  and private access token from your confirmation screen.
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="retrieve-link-input"
                  className="font-label text-label-sm text-light-primary"
                >
                  Private Confirmation Link
                </label>
                <input
                  id="retrieve-link-input"
                  type="text"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  placeholder="https://yoursite.com/?booking=...&token=..."
                  className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-[12px] text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                />
              </div>

              <div className="flex items-center gap-3 text-light-outline font-label text-[11px]">
                <span className="h-px flex-1 bg-light-outline-variant" aria-hidden="true" />
                <span>OR ENTER MANUALLY</span>
                <span className="h-px flex-1 bg-light-outline-variant" aria-hidden="true" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="retrieve-booking-id"
                    className="font-label text-label-sm text-light-primary"
                  >
                    Booking ID
                  </label>
                  <input
                    id="retrieve-booking-id"
                    type="text"
                    value={manualId}
                    onChange={(e) => setManualId(e.target.value)}
                    placeholder="Booking UUID"
                    className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-[12px] text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="retrieve-booking-token"
                    className="font-label text-label-sm text-light-primary"
                  >
                    Private Access Token
                  </label>
                  <input
                    id="retrieve-booking-token"
                    type="password"
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    placeholder="64-character token"
                    className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-[12px] text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                  />
                </div>
              </div>

              {retrieveError && (
                <p
                  role="alert"
                  className="p-gutter-sm px-gutter-md rounded-md bg-light-error-container text-light-on-error-container font-body text-body-sm"
                >
                  {retrieveError}
                </p>
              )}

              <button
                type="submit"
                disabled={retrieveLoading}
                className="self-start inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary active:scale-[0.98] transition-all cursor-pointer disabled:opacity-70"
              >
                {retrieveLoading && (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                )}
                <span>{retrieveLoading ? 'Verifying…' : 'Verify & Open Booking'}</span>
              </button>
            </form>
          ) : visibleList.length === 0 ? (
            <div className="p-gutter-xl rounded-lg border border-dashed border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
              <p className="font-title text-title-md text-light-primary">
                {activeTab === 'upcoming'
                  ? 'No upcoming bookings'
                  : activeTab === 'past'
                    ? 'No past sessions yet'
                    : 'No cancelled bookings'}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant max-w-sm">
                {activeTab === 'upcoming'
                  ? 'Book a mentorship session or switch to Retrieve Booking to open a booking using your private tracking link.'
                  : 'Sessions matching this tab will appear here automatically.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm mt-gutter-xs">
                {activeTab === 'upcoming' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveTab('retrieve')}
                      className="px-gutter-md py-gutter-sm rounded-md border border-light-primary text-light-primary font-label text-label-sm hover:bg-light-surface-container-low cursor-pointer"
                    >
                      Retrieve with Link
                    </button>
                    <a
                      href="#services"
                      onClick={onClose}
                      className="px-gutter-md py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-secondary transition-colors"
                    >
                      Explore Plans
                    </a>
                  </>
                )}
              </div>
            </div>
          ) : (
            <ul className="flex flex-col gap-gutter-sm">
              {visibleList.map((booking) => {
                const derived = deriveSessionTimes(booking);
                return (
                  <li key={booking.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedBookingId(booking.id)}
                      className="w-full text-left p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary transition-colors flex flex-col gap-gutter-xs cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-light-primary truncate">
                            {booking.serviceTitle}
                          </p>
                          <p className="font-mono text-[11px] text-light-on-surface-variant">
                            ID: {formatShortBookingId(booking.id)}
                          </p>
                        </div>
                        <span
                          className={`self-start inline-flex items-center px-gutter-sm py-0.5 rounded-full font-label text-[11px] whitespace-nowrap shrink-0 ${getBookingStatusBadgeClass(
                            booking.status
                          )}`}
                        >
                          {booking.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-1 font-body text-body-sm text-light-on-surface-variant">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-light-secondary shrink-0" aria-hidden="true" />
                          <span>
                            {booking.appointmentDateLabel ?? booking.planDetail}
                          </span>
                        </span>
                        {derived.sessionStartTime && (
                          <span className="inline-flex items-center gap-1 font-mono text-[12px] tabular-nums">
                            <Clock className="w-3.5 h-3.5 text-light-secondary shrink-0" aria-hidden="true" />
                            <span>
                              {derived.sessionStartTime}
                              {derived.sessionEndTime ? ` – ${derived.sessionEndTime}` : ''}
                            </span>
                          </span>
                        )}
                      </div>

                      {booking.adminNotes && booking.adminNotes.trim() && (
                        <p className="mt-1 px-2.5 py-1.5 rounded-sm bg-light-surface border border-light-secondary/30 font-body text-[12px] text-light-primary line-clamp-2">
                          Mentor note: {booking.adminNotes}
                        </p>
                      )}

                      <div className="pt-1 flex items-center justify-between text-[12px] font-label text-light-secondary">
                        <span>
                          {booking.studentName} · {derived.sessionDurationLabel}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <span>View Details</span>
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-gutter-sm px-gutter-md rounded-md bg-light-surface border border-light-outline-variant">
      <span className="block font-label text-[11px] text-light-on-surface-variant">{label}</span>
      <span className="block font-body text-body-sm text-light-primary font-medium mt-0.5">
        {value}
      </span>
    </div>
  );
}
