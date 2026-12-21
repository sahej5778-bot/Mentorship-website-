import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck2,
  CalendarPlus,
  ExternalLink,
  LogOut,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  formatCalendarEventTime,
  GoogleCalendarEventItem,
  parseBookingSlotDateTimes,
} from '../lib/googleCalendarApi';
import { BookingRecord } from '../types/seatSprint';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleCalendarPanelProps {
  isConnected: boolean;
  isConnecting: boolean;
  userEmail: string | null;
  authError: string | null;
  events: GoogleCalendarEventItem[];
  isLoadingEvents: boolean;
  eventsError: string | null;
  needsReauth: boolean;
  autoSyncEnabled: boolean;
  bookings: BookingRecord[];
  onConnect: () => void;
  onDisconnect: () => void;
  onRefreshEvents: () => void;
  onToggleAutoSync: (enabled: boolean) => void;
  onSyncSingleBooking: (booking: BookingRecord) => Promise<void>;
  onSyncAllBookings: (unsyncedBookings: BookingRecord[]) => Promise<void>;
  onDeleteCalendarEvent: (eventId: string, summary: string) => Promise<void>;
}

type PendingAction =
  | { type: 'create-one'; booking: BookingRecord }
  | { type: 'create-all'; bookings: BookingRecord[] }
  | { type: 'delete-event'; eventId: string; summary: string }
  | null;

export function GoogleCalendarPanel({
  isConnected,
  isConnecting,
  userEmail,
  authError,
  events,
  isLoadingEvents,
  eventsError,
  needsReauth,
  autoSyncEnabled,
  bookings,
  onConnect,
  onDisconnect,
  onRefreshEvents,
  onToggleAutoSync,
  onSyncSingleBooking,
  onSyncAllBookings,
  onDeleteCalendarEvent,
}: GoogleCalendarPanelProps) {
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [isExecutingAction, setIsExecutingAction] = useState(false);

  // Only bookings with a scheduled date & slot can become Calendar events
  const schedulableBookings = useMemo(
    () => bookings.filter((b) => Boolean(parseBookingSlotDateTimes(b))),
    [bookings]
  );

  // Match bookings against live Google Calendar events via private extended property
  const syncedEventByBookingId = useMemo(() => {
    const map = new Map<string, GoogleCalendarEventItem>();
    events.forEach((evt) => {
      const bookingId = evt.extendedProperties?.private?.seatSprintBookingId;
      if (bookingId) {
        map.set(bookingId, evt);
      }
    });
    return map;
  }, [events]);

  const unsyncedBookings = useMemo(
    () => schedulableBookings.filter((b) => !syncedEventByBookingId.has(b.id)),
    [schedulableBookings, syncedEventByBookingId]
  );

  const handleConfirmPendingAction = async () => {
    if (!pendingAction || isExecutingAction) return;
    setIsExecutingAction(true);
    try {
      if (pendingAction.type === 'create-one') {
        await onSyncSingleBooking(pendingAction.booking);
      } else if (pendingAction.type === 'create-all') {
        await onSyncAllBookings(pendingAction.bookings);
      } else if (pendingAction.type === 'delete-event') {
        await onDeleteCalendarEvent(pendingAction.eventId, pendingAction.summary);
      }
      setPendingAction(null);
    } finally {
      setIsExecutingAction(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="p-gutter-lg rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col items-center text-center gap-gutter-md">
        <div className="w-12 h-12 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center">
          <CalendarCheck2 className="w-6 h-6 text-electric" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1 max-w-md">
          <h3 className="font-headline text-title-lg text-light-primary">
            Connect Google Calendar
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Sign in with your mentor Google account to view upcoming events, sync Seat Sprint
            bookings directly to your Google Calendar with automatic reminders, and keep new
            appointments added whenever you have this panel connected.
          </p>
        </div>

        <GoogleSignInButton
          onClick={onConnect}
          disabled={isConnecting}
          label={isConnecting ? 'Connecting…' : 'Sign in with Google'}
        />

        {authError && (
          <p className="font-body text-body-sm text-light-error max-w-md" role="alert">
            {authError}
          </p>
        )}

        <p className="font-body text-[12px] text-light-on-surface-variant max-w-md">
          Calendar access stays strictly in memory for this session and clears when you sign out.
          Students also get a direct &ldquo;Add to Google Calendar&rdquo; button after booking.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      {/* Connected Header */}
      <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <CalendarCheck2 className="w-5 h-5 text-success shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-label text-label-sm text-light-primary">Google Calendar Connected</p>
            <p className="font-body text-[12px] text-light-on-surface-variant truncate">
              {userEmail ?? 'Signed in'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={onRefreshEvents}
            disabled={isLoadingEvents}
            className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-md border border-light-outline-variant bg-light-surface font-label text-[12px] text-light-primary hover:bg-light-surface-container transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoadingEvents ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onDisconnect}
            className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-md border border-light-outline-variant bg-light-surface font-label text-[12px] text-light-error hover:bg-light-error-container/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Disconnect</span>
          </button>
        </div>
      </div>

      {/* Auto-Sync Setting */}
      <label className="flex items-center justify-between gap-gutter-md px-gutter-md py-gutter-sm rounded-lg border border-light-outline-variant bg-light-surface cursor-pointer">
        <div>
          <span className="block font-label text-label-sm text-light-primary">
            Auto-add new bookings in this session
          </span>
          <span className="block font-body text-[12px] text-light-on-surface-variant">
            Automatically creates a Google Calendar event (IST, 30 &amp; 10 min reminders) when a
            live session is booked while connected.
          </span>
        </div>
        <input
          type="checkbox"
          checked={autoSyncEnabled}
          onChange={(e) => onToggleAutoSync(e.target.checked)}
          className="w-4 h-4 accent-light-primary shrink-0 cursor-pointer"
        />
      </label>

      {/* Re-auth / API Error Notice */}
      {eventsError && (
        <div
          role="alert"
          className="p-gutter-md rounded-lg bg-light-error-container text-light-on-error-container flex flex-wrap items-center justify-between gap-gutter-sm"
        >
          <div className="flex items-center gap-2 font-body text-body-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{eventsError}</span>
          </div>
          {needsReauth ? (
            <GoogleSignInButton onClick={onConnect} label="Reconnect Google" />
          ) : (
            <button
              type="button"
              onClick={onRefreshEvents}
              className="px-gutter-sm py-1 rounded-sm border border-current font-label text-[12px] cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Confirmation Banner (Mandatory before mutating/deleting Calendar events) */}
      {pendingAction && (
        <div
          role="alertdialog"
          aria-modal="false"
          aria-label="Confirm Google Calendar update"
          className="p-gutter-md rounded-lg border-2 border-light-primary bg-light-surface shadow-sm flex flex-col gap-gutter-sm"
        >
          <p className="font-title text-title-sm text-light-primary">
            {pendingAction.type === 'create-one' && 'Add this booking to Google Calendar?'}
            {pendingAction.type === 'create-all' &&
              `Add ${pendingAction.bookings.length} booking(s) to Google Calendar?`}
            {pendingAction.type === 'delete-event' && 'Remove this event from Google Calendar?'}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {pendingAction.type === 'create-one' &&
              `Creates "${pendingAction.booking.serviceTitle} — ${pendingAction.booking.studentName}" on ${pendingAction.booking.appointmentDateLabel ?? pendingAction.booking.appointmentDate} (${pendingAction.booking.preferredSlot}) with 30-min and 10-min reminders.`}
            {pendingAction.type === 'create-all' &&
              `This will create calendar events on your primary Google Calendar for: ${pendingAction.bookings
                .slice(0, 4)
                .map((b) => `${b.studentName} (${b.appointmentDateLabel ?? b.appointmentDate})`)
                .join(', ')}${
                pendingAction.bookings.length > 4
                  ? ` and ${pendingAction.bookings.length - 4} more`
                  : ''
              }.`}
            {pendingAction.type === 'delete-event' &&
              `Permanently removes "${pendingAction.summary}" from your Google Calendar. Your Supabase booking record stays unchanged.`}
          </p>
          <div className="flex items-center justify-end gap-gutter-xs">
            <button
              type="button"
              disabled={isExecutingAction}
              onClick={() => setPendingAction(null)}
              className="px-gutter-md py-1.5 rounded-md border border-light-outline-variant font-label text-label-sm text-light-primary hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isExecutingAction}
              onClick={() => {
                void handleConfirmPendingAction();
              }}
              className={`px-gutter-md py-1.5 rounded-md font-label text-label-sm text-white cursor-pointer disabled:opacity-60 ${
                pendingAction.type === 'delete-event'
                  ? 'bg-light-error hover:opacity-90'
                  : 'bg-light-primary hover:bg-light-secondary'
              }`}
            >
              {isExecutingAction
                ? 'Updating…'
                : pendingAction.type === 'delete-event'
                  ? 'Confirm Remove'
                  : 'Confirm & Add'}
            </button>
          </div>
        </div>
      )}

      {/* Section 1: Seat Sprint Bookings Sync */}
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h3 className="font-label text-label-lg text-light-primary">
            Seat Sprint Slot Bookings ({schedulableBookings.length})
          </h3>
          {unsyncedBookings.length > 0 && (
            <button
              type="button"
              onClick={() => setPendingAction({ type: 'create-all', bookings: unsyncedBookings })}
              className="inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-md bg-light-primary text-light-on-primary font-label text-[12px] hover:bg-light-secondary transition-colors cursor-pointer"
            >
              <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sync All Unsynced ({unsyncedBookings.length})</span>
            </button>
          )}
        </div>

        {schedulableBookings.length === 0 ? (
          <div className="p-gutter-md rounded-lg border border-dashed border-light-outline-variant text-center font-body text-body-sm text-light-on-surface-variant">
            No scheduled live-slot bookings yet. When a student books a 1:1 or test-analysis slot,
            it appears here to sync to your calendar.
          </div>
        ) : (
          <ul className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-lg overflow-hidden">
            {schedulableBookings.map((booking) => {
              const linkedEvent = syncedEventByBookingId.get(booking.id);
              return (
                <li
                  key={booking.id}
                  className="p-gutter-sm px-gutter-md bg-light-surface flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                >
                  <div className="min-w-0">
                    <p className="font-title text-body-sm font-semibold text-light-primary truncate">
                      {booking.studentName} — {booking.serviceTitle}
                    </p>
                    <p className="font-body text-[12px] text-light-on-surface-variant">
                      {booking.appointmentDateLabel ?? booking.appointmentDate} ·{' '}
                      <span className="font-mono">{booking.preferredSlot}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-gutter-xs shrink-0">
                    {linkedEvent ? (
                      <>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px]">
                          On Calendar
                        </span>
                        {linkedEvent.htmlLink && (
                          <a
                            href={linkedEvent.htmlLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-sm border border-light-outline-variant font-label text-[12px] text-light-primary hover:bg-light-surface-container-low"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove calendar event for ${booking.studentName}`}
                          onClick={() =>
                            setPendingAction({
                              type: 'delete-event',
                              eventId: linkedEvent.id,
                              summary:
                                linkedEvent.summary ??
                                `${booking.serviceTitle} — ${booking.studentName}`,
                            })
                          }
                          className="p-1.5 rounded-sm text-light-outline hover:text-light-error cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingAction({ type: 'create-one', booking })}
                        className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm border border-light-primary text-light-primary font-label text-[12px] hover:bg-light-primary hover:text-light-on-primary transition-colors cursor-pointer"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add to Calendar</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Section 2: Live Upcoming Google Calendar Events */}
      <div className="flex flex-col gap-gutter-xs">
        <h3 className="font-label text-label-lg text-light-primary">
          Upcoming Events on Your Calendar
        </h3>

        {isLoadingEvents ? (
          <div className="flex flex-col gap-2" aria-label="Loading Google Calendar events">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="p-gutter-md rounded-lg border border-dashed border-light-outline-variant text-center font-body text-body-sm text-light-on-surface-variant">
            No upcoming events found on your primary Google Calendar.
          </div>
        ) : (
          <ul className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-lg overflow-hidden">
            {events.map((evt) => {
              const isSeatSprint = Boolean(evt.extendedProperties?.private?.seatSprintBookingId);
              return (
                <li
                  key={evt.id}
                  className="p-gutter-sm px-gutter-md bg-light-surface flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <p className="font-title text-body-sm font-semibold text-light-primary truncate">
                        {evt.summary ?? '(Untitled event)'}
                      </p>
                      {isSeatSprint && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-light-surface-container text-light-secondary font-label text-[11px]">
                          Seat Sprint
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                      {formatCalendarEventTime(evt)}
                    </p>
                  </div>
                  {evt.htmlLink && (
                    <a
                      href={evt.htmlLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-label text-[12px] text-light-secondary hover:text-light-primary shrink-0"
                    >
                      <span>View</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
