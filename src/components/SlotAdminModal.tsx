import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Calendar, LogOut, Plus, Settings, Trash2, X } from 'lucide-react';
import { formatInr } from '../data/pricingConfig';
import {
  formatSlotDisplay,
  getEffectiveSlotStatus,
  getUpcomingDates,
} from '../data/slotConfig';
import { BackendSyncState } from '../lib/bookingRepository';
import { GoogleCalendarEventItem } from '../lib/googleCalendarApi';
import {
  BookingRecord,
  EnrollmentRecord,
  EnrollmentStatus,
  SlotOverridesMap,
  SlotPeriod,
  SlotStatus,
  TimeSlotDefinition,
} from '../types/seatSprint';
import { EnrollmentAdminPanel } from './EnrollmentAdminPanel';
import { GoogleCalendarPanel } from './GoogleCalendarPanel';

interface SlotAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  backendState: BackendSyncState;
  adminEmail: string | null;
  onAdminSignIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  onAdminSignOut: () => Promise<void>;
  timeSlots: TimeSlotDefinition[];
  slotOverrides: SlotOverridesMap;
  bookings: BookingRecord[];
  onSetSlotStatus: (dateIso: string, slotId: string, status: SlotStatus) => void;
  onAddSlot: (period: SlotPeriod, timeRange: string) => void;
  onUpdateSlot: (slotId: string, period: SlotPeriod, timeRange: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onDeleteBooking: (bookingId: string, reopenSlot: boolean) => void;
  calendarConnected: boolean;
  calendarConnecting: boolean;
  calendarUserEmail: string | null;
  calendarAuthError: string | null;
  calendarEvents: GoogleCalendarEventItem[];
  calendarLoadingEvents: boolean;
  calendarEventsError: string | null;
  calendarNeedsReauth: boolean;
  calendarAutoSync: boolean;
  onCalendarConnect: () => void;
  onCalendarDisconnect: () => void;
  onCalendarRefreshEvents: () => void;
  onCalendarToggleAutoSync: (enabled: boolean) => void;
  onCalendarSyncSingle: (booking: BookingRecord) => Promise<void>;
  onCalendarSyncAll: (unsyncedBookings: BookingRecord[]) => Promise<void>;
  onCalendarDeleteEvent: (eventId: string, summary: string) => Promise<void>;
  enrollments: EnrollmentRecord[];
  enrollmentsLoading: boolean;
  enrollmentsSetupRequired: boolean;
  enrollmentsError: string | null;
  onRefreshEnrollments: () => void;
  onUpdateEnrollmentStatus: (id: string, status: EnrollmentStatus) => Promise<void>;
  onSaveEnrollmentNotes: (id: string, notes: string) => Promise<void>;
  onDeleteEnrollment: (id: string) => Promise<void>;
}

type AdminTab = 'availability' | 'timings' | 'bookings' | 'enrollments' | 'calendar';

const STATUS_OPTIONS: { value: SlotStatus; label: string }[] = [
  { value: 'available', label: 'Available' },
  { value: 'booked', label: 'Booked' },
  { value: 'unavailable', label: 'Unavailable' },
];

export function SlotAdminModal({
  isOpen,
  onClose,
  backendState,
  adminEmail,
  onAdminSignIn,
  onAdminSignOut,
  timeSlots,
  slotOverrides,
  bookings,
  onSetSlotStatus,
  onAddSlot,
  onUpdateSlot,
  onDeleteSlot,
  onDeleteBooking,
  calendarConnected,
  calendarConnecting,
  calendarUserEmail,
  calendarAuthError,
  calendarEvents,
  calendarLoadingEvents,
  calendarEventsError,
  calendarNeedsReauth,
  calendarAutoSync,
  onCalendarConnect,
  onCalendarDisconnect,
  onCalendarRefreshEvents,
  onCalendarToggleAutoSync,
  onCalendarSyncSingle,
  onCalendarSyncAll,
  onCalendarDeleteEvent,
  enrollments,
  enrollmentsLoading,
  enrollmentsSetupRequired,
  enrollmentsError,
  onRefreshEnrollments,
  onUpdateEnrollmentStatus,
  onSaveEnrollmentNotes,
  onDeleteEnrollment,
}: SlotAdminModalProps) {
  const upcomingDates = useMemo(() => getUpcomingDates(6), []);
  const [activeTab, setActiveTab] = useState<AdminTab>('availability');
  const [selectedDateIso, setSelectedDateIso] = useState<string>(upcomingDates[0]?.iso ?? '');

  const [newPeriod, setNewPeriod] = useState<SlotPeriod>('Evening');
  const [newRange, setNewRange] = useState('');
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [editPeriod, setEditPeriod] = useState<SlotPeriod>('Morning');
  const [editRange, setEditRange] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const requiresAdminAuth = backendState === 'connected' && !adminEmail;

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Enter your Supabase Auth mentor email and password.');
      return;
    }
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await onAdminSignIn(loginEmail.trim(), loginPassword);
      if (!res.ok) {
        setAuthError(res.error ?? 'Sign-in failed. Check your email and password.');
        return;
      }
      setLoginPassword('');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newRange.trim();
    if (!trimmed) {
      setFormError('Enter a time range (e.g., 8:00 PM – 9:00 PM).');
      return;
    }
    setFormError(null);
    onAddSlot(newPeriod, trimmed);
    setNewRange('');
  };

  const startEdit = (slot: TimeSlotDefinition) => {
    setEditingSlotId(slot.id);
    setEditPeriod(slot.period);
    setEditRange(slot.timeRange);
    setFormError(null);
  };

  const saveEdit = () => {
    if (!editingSlotId) return;
    const trimmed = editRange.trim();
    if (!trimmed) {
      setFormError('Time range cannot be empty.');
      return;
    }
    onUpdateSlot(editingSlotId, editPeriod, trimmed);
    setEditingSlotId(null);
    setFormError(null);
  };

  return (
    <div
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-primary/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-panel w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl bg-light-surface border border-light-outline-variant shadow-[var(--shadow-flagship)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md bg-light-primary text-light-on-primary">
          <div className="flex items-center gap-gutter-sm">
            <Settings className="w-5 h-5 text-electric shrink-0" aria-hidden="true" />
            <div>
              <h2 id="admin-modal-title" className="font-headline text-title-lg text-light-on-primary">
                Mentor Admin Panel
              </h2>
              <p className="font-body text-body-sm text-light-primary-container">
                {adminEmail
                  ? `Signed in as ${adminEmail}`
                  : 'Manage slot availability, edit timings, and review mentorship bookings.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-gutter-xs">
            {adminEmail && (
              <button
                type="button"
                onClick={onAdminSignOut}
                className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-md border border-light-secondary text-light-on-primary font-label text-[12px] hover:bg-light-secondary transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              aria-label="Close Admin Panel"
              onClick={onClose}
              className="w-9 h-9 rounded-md border border-light-secondary text-light-on-primary flex items-center justify-center hover:bg-light-secondary transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* One-time SQL setup banner if Supabase tables are missing */}
        {backendState === 'setup-required' && (
          <div className="shrink-0 px-gutter-lg py-gutter-sm bg-light-surface-container border-b border-light-outline-variant font-body text-body-sm text-light-primary">
            Run <span className="font-mono font-semibold">supabase/schema.sql</span> once in your
            Supabase SQL Editor to enable live cloud sync and admin sign-in. Until then, changes
            stay in this browser only.
          </div>
        )}

        {requiresAdminAuth ? (
          <div className="p-gutter-xl flex flex-col items-center">
            <form
              onSubmit={handleSignInSubmit}
              className="w-full max-w-md flex flex-col gap-gutter-md"
            >
              <div>
                <h3 className="font-headline text-title-lg text-light-primary">
                  Mentor Sign-In Required
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Sign in with your Supabase Auth mentor account to view student bookings and edit
                  slot availability securely.
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="admin-email" className="font-label text-label-sm text-light-primary">
                  Email Address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="mentor@example.com"
                  className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="admin-password" className="font-label text-label-sm text-light-primary">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                />
              </div>
              {authError && (
                <p className="font-body text-body-sm text-light-error" role="alert">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer disabled:opacity-60"
              >
                {authLoading ? 'Signing In…' : 'Sign In to Admin Panel'}
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Tabs */}
            <div className="shrink-0 px-gutter-lg pt-gutter-md pb-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('availability')}
                  className={`flex-1 px-gutter-sm py-gutter-xs rounded-md font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'availability'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  Slot Availability
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('timings')}
                  className={`flex-1 px-gutter-sm py-gutter-xs rounded-md font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'timings'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  Timings ({timeSlots.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('bookings')}
                  className={`flex-1 px-gutter-sm py-gutter-xs rounded-md font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'bookings'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  Bookings ({bookings.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('enrollments');
                    onRefreshEnrollments();
                  }}
                  className={`flex-1 px-gutter-sm py-gutter-xs rounded-md font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'enrollments'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  Enrollments ({enrollments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('calendar')}
                  className={`flex-1 px-gutter-sm py-gutter-xs rounded-md font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'calendar'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  Google Calendar{calendarConnected ? ' ✓' : ''}
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
              {/* Tab 1: Per-Date Slot Availability */}
              {activeTab === 'availability' && (
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center gap-1.5 font-label text-label-sm text-light-primary">
                      <Calendar className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                      <span>Select Date to Update</span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-gutter-xs">
                      {upcomingDates.map((d) => {
                        const active = d.iso === selectedDateIso;
                        return (
                          <button
                            key={d.iso}
                            type="button"
                            onClick={() => setSelectedDateIso(d.iso)}
                            className={`px-gutter-xs py-gutter-xs rounded-md border text-center cursor-pointer transition-colors ${
                              active
                                ? 'bg-light-primary border-light-primary text-light-on-primary'
                                : 'bg-light-surface border-light-outline-variant text-light-primary hover:bg-light-surface-container-low'
                            }`}
                          >
                            <span className="block text-[11px] opacity-80">{d.weekday}</span>
                            <span className="block font-semibold text-body-sm tabular-nums">
                              {d.dayLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-lg overflow-hidden">
                    {timeSlots.map((slot) => {
                      const status = getEffectiveSlotStatus(slot, selectedDateIso, slotOverrides);
                      return (
                        <div
                          key={slot.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm bg-light-surface"
                        >
                          <span className="font-body text-body-sm text-light-primary">
                            <span className="font-label font-semibold text-light-secondary mr-1.5">
                              {slot.period}
                            </span>
                            <span className="font-mono tabular-nums">{slot.timeRange}</span>
                          </span>

                          <div className="flex items-center gap-1 p-0.5 rounded-md bg-light-surface-container-low border border-light-outline-variant">
                            {STATUS_OPTIONS.map((opt) => {
                              const active = status === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    onSetSlotStatus(selectedDateIso, slot.id, opt.value)
                                  }
                                  className={`px-gutter-sm py-1 rounded-sm font-label text-[12px] transition-colors cursor-pointer whitespace-nowrap ${
                                    active
                                      ? opt.value === 'available'
                                        ? 'bg-success text-white'
                                        : opt.value === 'booked'
                                          ? 'bg-light-primary text-light-on-primary'
                                          : 'bg-light-outline text-white'
                                      : 'text-light-on-surface-variant hover:text-light-primary'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Changes apply immediately to the booking popup. Booked and Unavailable slots are
                    automatically disabled for students.
                  </p>
                </div>
              )}

              {/* Tab 2: Add / Edit / Delete Slot Timings */}
              {activeTab === 'timings' && (
                <div className="flex flex-col gap-gutter-md">
                  <form
                    onSubmit={handleAddSubmit}
                    className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col sm:flex-row gap-gutter-sm"
                  >
                    <select
                      value={newPeriod}
                      onChange={(e) => setNewPeriod(e.target.value as SlotPeriod)}
                      aria-label="New slot period"
                      className="px-gutter-sm py-gutter-sm rounded-md bg-light-surface border border-light-outline-variant font-body text-body-sm text-light-primary"
                    >
                      <option value="Morning">Morning</option>
                      <option value="Afternoon">Afternoon</option>
                      <option value="Evening">Evening</option>
                    </select>
                    <input
                      type="text"
                      value={newRange}
                      onChange={(e) => setNewRange(e.target.value)}
                      placeholder="e.g., 8:00 PM – 9:00 PM"
                      className="flex-1 px-gutter-md py-gutter-sm rounded-md bg-light-surface border border-light-outline-variant font-body text-body-sm text-light-primary"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1 px-gutter-md py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-secondary cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Add Slot</span>
                    </button>
                  </form>

                  {formError && (
                    <p className="font-body text-body-sm text-light-error" role="alert">
                      {formError}
                    </p>
                  )}

                  <ul className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-lg overflow-hidden">
                    {timeSlots.map((slot) => (
                      <li
                        key={slot.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm bg-light-surface"
                      >
                        {editingSlotId === slot.id ? (
                          <div className="flex-1 flex flex-wrap items-center gap-gutter-xs">
                            <select
                              value={editPeriod}
                              onChange={(e) => setEditPeriod(e.target.value as SlotPeriod)}
                              className="px-gutter-sm py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-body-sm"
                            >
                              <option value="Morning">Morning</option>
                              <option value="Afternoon">Afternoon</option>
                              <option value="Evening">Evening</option>
                            </select>
                            <input
                              type="text"
                              value={editRange}
                              onChange={(e) => setEditRange(e.target.value)}
                              className="flex-1 min-w-[160px] px-gutter-sm py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-body-sm"
                            />
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="px-gutter-sm py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-[12px] cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSlotId(null)}
                              className="px-gutter-sm py-1 rounded-sm border border-light-outline-variant font-label text-[12px] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="font-body text-body-sm text-light-primary">
                              {formatSlotDisplay(slot)}
                            </span>
                            <div className="flex items-center gap-gutter-xs shrink-0">
                              <button
                                type="button"
                                onClick={() => startEdit(slot)}
                                className="px-gutter-sm py-1 rounded-sm border border-light-outline-variant font-label text-[12px] text-light-primary hover:bg-light-surface-container-low cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${formatSlotDisplay(slot)}`}
                                onClick={() => onDeleteSlot(slot.id)}
                                className="p-1.5 rounded-sm text-light-outline hover:text-light-error cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Tab 3: Submitted Bookings */}
              {activeTab === 'bookings' && (
                <div className="flex flex-col gap-gutter-md">
                  {bookings.length === 0 ? (
                    <div className="p-gutter-xl rounded-lg border border-dashed border-light-outline-variant text-center font-body text-body-sm text-light-on-surface-variant">
                      No mentorship bookings have been submitted yet.
                    </div>
                  ) : (
                    <ul className="flex flex-col gap-gutter-sm">
                      {bookings.map((booking) => (
                        <li
                          key={booking.id}
                          className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
                            <div>
                              <p className="font-title text-title-md text-light-primary">
                                {booking.serviceTitle}
                              </p>
                              <p className="font-body text-body-sm text-light-on-surface-variant">
                                {booking.studentName} · {booking.stage} ·{' '}
                                <span className="font-mono text-light-primary tabular-nums">
                                  {booking.amountInr !== undefined
                                    ? formatInr(booking.amountInr)
                                    : booking.priceLabel}
                                </span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onDeleteBooking(booking.id, Boolean(booking.slotId))}
                              className="inline-flex items-center gap-1 text-light-error font-label text-[12px] hover:underline cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{booking.slotId ? 'Cancel & Reopen Slot' : 'Remove'}</span>
                            </button>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface">
                            {booking.appointmentDateLabel
                              ? `${booking.appointmentDateLabel} · ${booking.preferredSlot}`
                              : booking.preferredSlot}
                          </p>
                          {(booking.email || booking.whatsapp || booking.contact) && (
                            <p className="font-body text-body-sm text-light-on-surface-variant">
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
                            <p className="font-body text-body-sm text-light-primary">
                              Test: {booking.testDetails}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Tab 4: Enrollment Management */}
              {activeTab === 'enrollments' && (
                <EnrollmentAdminPanel
                  enrollments={enrollments}
                  isLoading={enrollmentsLoading}
                  setupRequired={enrollmentsSetupRequired}
                  error={enrollmentsError}
                  onRefresh={onRefreshEnrollments}
                  onUpdateStatus={onUpdateEnrollmentStatus}
                  onSaveNotes={onSaveEnrollmentNotes}
                  onDeleteEnrollment={onDeleteEnrollment}
                />
              )}

              {/* Tab 5: Google Calendar Sync */}
              {activeTab === 'calendar' && (
                <GoogleCalendarPanel
                  isConnected={calendarConnected}
                  isConnecting={calendarConnecting}
                  userEmail={calendarUserEmail}
                  authError={calendarAuthError}
                  events={calendarEvents}
                  isLoadingEvents={calendarLoadingEvents}
                  eventsError={calendarEventsError}
                  needsReauth={calendarNeedsReauth}
                  autoSyncEnabled={calendarAutoSync}
                  bookings={bookings}
                  onConnect={onCalendarConnect}
                  onDisconnect={onCalendarDisconnect}
                  onRefreshEvents={onCalendarRefreshEvents}
                  onToggleAutoSync={onCalendarToggleAutoSync}
                  onSyncSingleBooking={onCalendarSyncSingle}
                  onSyncAllBookings={onCalendarSyncAll}
                  onDeleteCalendarEvent={onCalendarDeleteEvent}
                />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
