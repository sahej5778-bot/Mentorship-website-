import { useCallback, useEffect, useState } from 'react';
import { AboutMentorSection } from './components/AboutMentorSection';
import { BookingModal } from './components/BookingModal';
import { BookingsModal } from './components/BookingsModal';
import { FaqSection } from './components/FaqSection';
import { FinalCtaSection } from './components/FinalCtaSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { InfoModal } from './components/InfoModal';
import { Navbar } from './components/Navbar';
import { ServicesSection } from './components/ServicesSection';
import { SlotAdminModal } from './components/SlotAdminModal';
import { TrustSection } from './components/TrustSection';
import { WhySeatSprintSection } from './components/WhySeatSprintSection';
import {
  buildSlotOverrideKey,
  getEffectiveSlotStatus,
  INITIAL_TIME_SLOTS,
} from './data/slotConfig';
import {
  BackendSyncState,
  cancelBookingInDb,
  deleteTimeSlotInDb,
  fetchAdminBookings,
  fetchPublicSchedule,
  insertTimeSlotInDb,
  submitBookingToSupabase,
  updateTimeSlotInDb,
  upsertSlotAvailabilityInDb,
} from './lib/bookingRepository';
import {
  createCalendarEventForBooking,
  deleteCalendarEventById,
  GoogleCalendarEventItem,
  listUpcomingCalendarEvents,
} from './lib/googleCalendarApi';
import {
  clearGoogleCalendarAccessToken,
  getGoogleCalendarAccessToken,
  initGoogleCalendarAuth,
  signInWithGoogleCalendar,
  signOutGoogleCalendar,
} from './lib/googleCalendarAuth';
import {
  deleteEnrollmentInDb,
  fetchAdminEnrollments,
  updateEnrollmentInDb,
} from './lib/enrollmentRepository';
import { supabase } from './lib/supabaseClient';
import {
  BookingRecord,
  BookingTarget,
  DurationOption,
  EnrollmentRecord,
  EnrollmentStatus,
  LegalDocKey,
  LongTermPlanId,
  ServiceId,
  SlotOverridesMap,
  SlotPeriod,
  SlotStatus,
  SocialChannel,
  TimeSlotDefinition,
} from './types/seatSprint';

const STORAGE_KEYS = {
  bookings: 'seat_sprint_bookings_v1',
  timeSlots: 'seat_sprint_time_slots_v1',
  slotOverrides: 'seat_sprint_slot_overrides_v1',
  calendarAutoSync: 'seat_sprint_calendar_autosync_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [selectedDuration, setSelectedDuration] = useState<DurationOption>('30');
  const [selectedLtPlan, setSelectedLtPlan] = useState<LongTermPlanId>('monthly');

  const [bookings, setBookings] = useState<BookingRecord[]>(() =>
    readStorage(STORAGE_KEYS.bookings, [])
  );
  const [adminBookings, setAdminBookings] = useState<BookingRecord[]>([]);
  const [timeSlots, setTimeSlots] = useState<TimeSlotDefinition[]>(() =>
    readStorage(STORAGE_KEYS.timeSlots, INITIAL_TIME_SLOTS)
  );
  const [slotOverrides, setSlotOverrides] = useState<SlotOverridesMap>(() =>
    readStorage(STORAGE_KEYS.slotOverrides, {})
  );

  const [backendState, setBackendState] = useState<BackendSyncState>('checking');
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  // Google Calendar (in-memory OAuth token only; never stored in localStorage)
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [calendarConnecting, setCalendarConnecting] = useState(false);
  const [calendarUserEmail, setCalendarUserEmail] = useState<string | null>(null);
  const [calendarAuthError, setCalendarAuthError] = useState<string | null>(null);
  const [calendarEvents, setCalendarEvents] = useState<GoogleCalendarEventItem[]>([]);
  const [calendarLoadingEvents, setCalendarLoadingEvents] = useState(false);
  const [calendarEventsError, setCalendarEventsError] = useState<string | null>(null);
  const [calendarNeedsReauth, setCalendarNeedsReauth] = useState(false);
  const [calendarAutoSync, setCalendarAutoSync] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.calendarAutoSync, true)
  );

  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);
  const [adminEnrollments, setAdminEnrollments] = useState<EnrollmentRecord[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [enrollmentsSetupRequired, setEnrollmentsSetupRequired] = useState(false);
  const [enrollmentsError, setEnrollmentsError] = useState<string | null>(null);
  const [bookingsOpen, setBookingsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [activeInfoDoc, setActiveInfoDoc] = useState<LegalDocKey | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const refreshSchedule = useCallback(async () => {
    const result = await fetchPublicSchedule();
    setBackendState(result.state);
    if (result.state === 'connected' && result.timeSlots && result.slotOverrides) {
      setTimeSlots(result.timeSlots);
      setSlotOverrides(result.slotOverrides);
    }
  }, []);

  const refreshAdminBookings = useCallback(async () => {
    const result = await fetchAdminBookings();
    if (result.ok) {
      setAdminBookings(result.bookings);
    }
  }, []);

  const refreshAdminEnrollments = useCallback(async () => {
    setEnrollmentsLoading(true);
    setEnrollmentsError(null);
    try {
      const result = await fetchAdminEnrollments();
      setEnrollmentsSetupRequired(Boolean(result.setupRequired));
      if (!result.ok) {
        setEnrollmentsError(result.error ?? 'Could not load enrollments.');
        return;
      }
      setAdminEnrollments(result.enrollments);
    } finally {
      setEnrollmentsLoading(false);
    }
  }, []);

  const refreshCalendarEvents = useCallback(async (overrideToken?: string) => {
    const token = overrideToken ?? getGoogleCalendarAccessToken();
    if (!token) {
      setCalendarConnected(false);
      setCalendarNeedsReauth(true);
      return;
    }
    setCalendarLoadingEvents(true);
    setCalendarEventsError(null);
    setCalendarNeedsReauth(false);
    try {
      const res = await listUpcomingCalendarEvents(token);
      if (!res.ok) {
        if (res.unauthorized) {
          clearGoogleCalendarAccessToken();
          setCalendarNeedsReauth(true);
        }
        setCalendarEventsError(res.error);
        return;
      }
      setCalendarEvents(res.data);
    } finally {
      setCalendarLoadingEvents(false);
    }
  }, []);

  // Load live schedule from Supabase on mount
  useEffect(() => {
    void refreshSchedule();
  }, [refreshSchedule]);

  // Listen to Firebase Auth state for Google Calendar (clears token on sign-out)
  useEffect(() => {
    const unsubscribe = initGoogleCalendarAuth(
      (signedInUser, accessToken) => {
        setCalendarConnected(true);
        setCalendarUserEmail(signedInUser.email);
        setCalendarAuthError(null);
        setCalendarNeedsReauth(false);
        void refreshCalendarEvents(accessToken);
      },
      () => {
        setCalendarConnected(false);
        setCalendarUserEmail(null);
        setCalendarEvents([]);
      }
    );
    return unsubscribe;
  }, [refreshCalendarEvents]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.calendarAutoSync, JSON.stringify(calendarAutoSync));
    } catch {
      // Ignore storage quota errors
    }
  }, [calendarAutoSync]);

  // Keep Supabase Auth mentor session in sync
  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      const email = data.session?.user?.email ?? null;
      setAdminEmail(email);
      if (email) {
        void refreshAdminBookings();
        void refreshAdminEnrollments();
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      const email = session?.user?.email ?? null;
      setAdminEmail(email);
      if (email) {
        void refreshAdminBookings();
        void refreshAdminEnrollments();
      } else {
        setAdminBookings([]);
        setAdminEnrollments([]);
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [refreshAdminBookings, refreshAdminEnrollments]);

  // Persist local student copy (and fallback state if schema isn't run yet)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings));
    } catch {
      // Ignore storage quota errors
    }
  }, [bookings]);

  useEffect(() => {
    try {
      if (backendState !== 'connected') {
        localStorage.setItem(STORAGE_KEYS.timeSlots, JSON.stringify(timeSlots));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [timeSlots, backendState]);

  useEffect(() => {
    try {
      if (backendState !== 'connected') {
        localStorage.setItem(STORAGE_KEYS.slotOverrides, JSON.stringify(slotOverrides));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [slotOverrides, backendState]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleOpenBooking = (serviceId: ServiceId) => {
    if (supabase) {
      void refreshSchedule();
    }
    setBookingTarget({
      serviceId,
      duration: serviceId === 'one-to-one' ? selectedDuration : undefined,
      ltPlanId: serviceId === 'long-term' ? selectedLtPlan : undefined,
    });
  };

  const handleUpdateEnrollmentStatus = async (id: string, status: EnrollmentStatus) => {
    const prev = adminEnrollments;
    setAdminEnrollments((curr) =>
      curr.map((item) => (item.id === id ? { ...item, status } : item))
    );
    const res = await updateEnrollmentInDb(id, { status });
    if (!res.ok) {
      setAdminEnrollments(prev);
      setToastMessage(res.error ?? 'Could not update enrollment status');
      return;
    }
    setToastMessage(`Status updated to ${status}`);
  };

  const handleSaveEnrollmentNotes = async (id: string, adminNotes: string) => {
    const res = await updateEnrollmentInDb(id, { adminNotes });
    if (!res.ok) {
      setToastMessage(res.error ?? 'Could not save admin note');
      return;
    }
    setAdminEnrollments((curr) =>
      curr.map((item) => (item.id === id ? { ...item, adminNotes } : item))
    );
    setToastMessage('Admin note saved');
  };

  const handleDeleteEnrollment = async (id: string) => {
    const res = await deleteEnrollmentInDb(id);
    if (!res.ok) {
      setToastMessage(res.error ?? 'Could not delete enrollment');
      return;
    }
    setAdminEnrollments((curr) => curr.filter((item) => item.id !== id));
    setToastMessage('Enrollment deleted');
  };

  const handleConfirmBooking = async (
    record: Omit<BookingRecord, 'id' | 'createdAt' | 'status'>,
    dateIso?: string,
    slotId?: string
  ): Promise<{
    ok: boolean;
    error?: string;
    errorCode?: string;
    syncedToMentorCalendar?: boolean;
  }> => {
    // Live Supabase mode: always call the atomic RPC when Supabase is configured
    // so bookings never silently fall back to localStorage due to a stale state.
    if (supabase) {
      const dbResult = await submitBookingToSupabase(record);
      if (!dbResult.ok) {
        if (dbResult.code === 'SLOT_UNAVAILABLE') {
          await refreshSchedule();
        }
        return { ok: false, error: dbResult.error, errorCode: dbResult.code };
      }

      setBackendState('connected');
      const confirmedRecord: BookingRecord = {
        ...record,
        id: dbResult.id,
        createdAt: dbResult.createdAt,
        status: dbResult.status,
      };
      setBookings((prev) => [confirmedRecord, ...prev]);
      if (dateIso && slotId) {
        const key = buildSlotOverrideKey(dateIso, slotId);
        setSlotOverrides((prev) => ({ ...prev, [key]: 'booked' }));
      }
      if (adminEmail) {
        void refreshAdminBookings();
      }
      void refreshSchedule();

      // If mentor's Google Calendar is connected in this session with auto-sync enabled,
      // push the new live-slot booking directly to Google Calendar.
      let syncedToMentorCalendar = false;
      const calToken = getGoogleCalendarAccessToken();
      if (calendarConnected && calendarAutoSync && calToken && dateIso && slotId) {
        const calRes = await createCalendarEventForBooking(calToken, confirmedRecord);
        if (calRes.ok) {
          syncedToMentorCalendar = true;
          void refreshCalendarEvents(calToken);
        } else if (calRes.unauthorized) {
          clearGoogleCalendarAccessToken();
          setCalendarNeedsReauth(true);
        }
      }

      setToastMessage(
        syncedToMentorCalendar
          ? `Saved booking & added to Google Calendar`
          : `Saved booking for ${record.serviceTitle} in Supabase`
      );
      return { ok: true, syncedToMentorCalendar };
    }

    // Local-only fallback when Supabase environment variables are not configured
    if (dateIso && slotId) {
      const slot = timeSlots.find((s) => s.id === slotId);
      if (!slot) {
        return { ok: false, error: 'Selected time slot no longer exists. Please choose another.' };
      }
      const currentStatus = getEffectiveSlotStatus(slot, dateIso, slotOverrides);
      if (currentStatus !== 'available') {
        return {
          ok: false,
          error: 'This time slot has already been booked or marked unavailable. Please select another slot.',
          errorCode: 'SLOT_UNAVAILABLE',
        };
      }
      const overrideKey = buildSlotOverrideKey(dateIso, slotId);
      setSlotOverrides((prev) => ({ ...prev, [overrideKey]: 'booked' }));
    }

    const newBooking: BookingRecord = {
      ...record,
      id: `booking-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'Confirmed Request',
    };
    setBookings((prev) => [newBooking, ...prev]);
    setToastMessage('Saved locally (Supabase environment variables are not configured)');
    return { ok: true };
  };

  const handleDeleteLocalBooking = (id: string) => {
    setBookings((prev) => prev.filter((booking) => booking.id !== id));
    setToastMessage('Removed from My Bookings');
  };

  const handleAdminDeleteBooking = async (id: string, reopenSlot = false) => {
    if (backendState === 'connected' && adminEmail) {
      const res = await cancelBookingInDb(id, reopenSlot);
      if (!res.ok) {
        setToastMessage(res.error ?? 'Could not cancel booking');
        return;
      }
      await Promise.all([refreshAdminBookings(), refreshSchedule()]);
      setBookings((prev) => prev.filter((booking) => booking.id !== id));
      setToastMessage(reopenSlot ? 'Booking cancelled and slot reopened' : 'Booking removed');
      return;
    }

    const targetBooking = bookings.find((b) => b.id === id);
    if (reopenSlot && targetBooking?.appointmentDate && targetBooking?.slotId) {
      const key = buildSlotOverrideKey(targetBooking.appointmentDate, targetBooking.slotId);
      setSlotOverrides((prev) => ({ ...prev, [key]: 'available' }));
    }
    setBookings((prev) => prev.filter((booking) => booking.id !== id));
    setToastMessage(reopenSlot ? 'Booking cancelled and slot reopened' : 'Booking removed');
  };

  const handleSetSlotStatus = async (dateIso: string, slotId: string, status: SlotStatus) => {
    const key = buildSlotOverrideKey(dateIso, slotId);
    setSlotOverrides((prev) => ({ ...prev, [key]: status }));

    if (backendState === 'connected' && adminEmail) {
      const res = await upsertSlotAvailabilityInDb(dateIso, slotId, status);
      if (!res.ok) {
        setToastMessage(res.error ?? 'Could not update slot status');
        await refreshSchedule();
      }
    }
  };

  const handleAddSlot = async (period: SlotPeriod, timeRange: string) => {
    const newSlot: TimeSlotDefinition = {
      id: `slot-${Date.now()}`,
      period,
      timeRange,
      defaultStatus: 'available',
    };

    if (backendState === 'connected' && adminEmail) {
      const sortOrder = (timeSlots.length + 1) * 10;
      const res = await insertTimeSlotInDb(newSlot, sortOrder);
      if (!res.ok) {
        setToastMessage(res.error ?? 'Could not add time slot');
        return;
      }
      await refreshSchedule();
    } else {
      setTimeSlots((prev) => [...prev, newSlot]);
    }
    setToastMessage(`Added ${period}: ${timeRange}`);
  };

  const handleUpdateSlot = async (slotId: string, period: SlotPeriod, timeRange: string) => {
    if (backendState === 'connected' && adminEmail) {
      const res = await updateTimeSlotInDb(slotId, period, timeRange);
      if (!res.ok) {
        setToastMessage(res.error ?? 'Could not update time slot');
        return;
      }
      await refreshSchedule();
    } else {
      setTimeSlots((prev) =>
        prev.map((slot) => (slot.id === slotId ? { ...slot, period, timeRange } : slot))
      );
    }
    setToastMessage('Time slot updated');
  };

  const handleDeleteSlot = async (slotId: string) => {
    if (backendState === 'connected' && adminEmail) {
      const res = await deleteTimeSlotInDb(slotId);
      if (!res.ok) {
        setToastMessage(res.error ?? 'Could not delete time slot');
        return;
      }
      await refreshSchedule();
    } else {
      setTimeSlots((prev) => prev.filter((slot) => slot.id !== slotId));
      setSlotOverrides((prev) => {
        const next: SlotOverridesMap = {};
        Object.entries(prev).forEach(([key, value]) => {
          if (!key.endsWith(`__${slotId}`)) {
            next[key] = value;
          }
        });
        return next;
      });
    }
    setToastMessage('Time slot removed');
  };

  const handleAdminSignIn = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return { ok: false, error: error.message };
    }
    await refreshAdminBookings();
    return { ok: true };
  };

  const handleAdminSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setAdminEmail(null);
    setAdminBookings([]);
    setToastMessage('Signed out of Admin Panel');
  };

  const handleCalendarConnect = async () => {
    setCalendarConnecting(true);
    setCalendarAuthError(null);
    try {
      const { user, accessToken } = await signInWithGoogleCalendar();
      setCalendarConnected(true);
      setCalendarUserEmail(user.email);
      setCalendarNeedsReauth(false);
      setToastMessage('Google Calendar connected');
      await refreshCalendarEvents(accessToken);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.';
      setCalendarAuthError(msg);
    } finally {
      setCalendarConnecting(false);
    }
  };

  const handleCalendarDisconnect = async () => {
    await signOutGoogleCalendar();
    setCalendarConnected(false);
    setCalendarUserEmail(null);
    setCalendarEvents([]);
    setCalendarEventsError(null);
    setCalendarNeedsReauth(false);
    setToastMessage('Disconnected Google Calendar');
  };

  const handleCalendarSyncSingle = async (booking: BookingRecord) => {
    const token = getGoogleCalendarAccessToken();
    if (!token) {
      setCalendarNeedsReauth(true);
      setCalendarEventsError('Your Google Calendar session expired. Please sign in again.');
      return;
    }
    const res = await createCalendarEventForBooking(token, booking);
    if (!res.ok) {
      if (res.unauthorized) {
        clearGoogleCalendarAccessToken();
        setCalendarNeedsReauth(true);
      }
      setCalendarEventsError(res.error);
      return;
    }
    setToastMessage(`Added ${booking.studentName} to Google Calendar`);
    await refreshCalendarEvents(token);
  };

  const handleCalendarSyncAll = async (unsyncedBookings: BookingRecord[]) => {
    const token = getGoogleCalendarAccessToken();
    if (!token) {
      setCalendarNeedsReauth(true);
      setCalendarEventsError('Your Google Calendar session expired. Please sign in again.');
      return;
    }
    let successCount = 0;
    for (const booking of unsyncedBookings) {
      const res = await createCalendarEventForBooking(token, booking);
      if (!res.ok) {
        if (res.unauthorized) {
          clearGoogleCalendarAccessToken();
          setCalendarNeedsReauth(true);
        }
        setCalendarEventsError(res.error);
        break;
      }
      successCount += 1;
    }
    if (successCount > 0) {
      setToastMessage(`Added ${successCount} booking(s) to Google Calendar`);
      await refreshCalendarEvents(token);
    }
  };

  const handleCalendarDeleteEvent = async (eventId: string, summary: string) => {
    const token = getGoogleCalendarAccessToken();
    if (!token) {
      setCalendarNeedsReauth(true);
      setCalendarEventsError('Your Google Calendar session expired. Please sign in again.');
      return;
    }
    const res = await deleteCalendarEventById(token, eventId);
    if (!res.ok) {
      if (res.unauthorized) {
        clearGoogleCalendarAccessToken();
        setCalendarNeedsReauth(true);
      }
      setCalendarEventsError(res.error);
      return;
    }
    setToastMessage(`Removed "${summary}" from Google Calendar`);
    await refreshCalendarEvents(token);
  };

  const handleSocialClick = (channel: SocialChannel) => {
    const labels: Record<SocialChannel, string> = {
      youtube: 'YouTube (@SeatSprintNEET) link ready to connect.',
      instagram: 'Instagram (@seatsprint.neet) link ready to connect.',
      linkedin: 'LinkedIn (Seat Sprint NEET Mentorship) link ready to connect.',
    };
    setToastMessage(labels[channel]);
  };

  const displayedAdminBookings =
    backendState === 'connected' && adminEmail ? adminBookings : bookings;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Navbar onOpenBookings={() => setBookingsOpen(true)} bookingCount={bookings.length} />

      <main id="top" className="flex-1">
        <HeroSection onChooseService={handleOpenBooking} />

        <TrustSection />

        <ServicesSection
          selectedDuration={selectedDuration}
          selectedLtPlan={selectedLtPlan}
          onSelectDuration={setSelectedDuration}
          onSelectLtPlan={setSelectedLtPlan}
          onChooseService={handleOpenBooking}
        />

        <HowItWorksSection />

        <WhySeatSprintSection />

        <AboutMentorSection />

        <FaqSection />

        <FinalCtaSection />
      </main>

      <Footer
        onOpenLegalDoc={setActiveInfoDoc}
        onSocialClick={handleSocialClick}
        onOpenAdmin={() => {
          void refreshSchedule();
          if (adminEmail) {
            void refreshAdminBookings();
            void refreshAdminEnrollments();
          }
          setAdminOpen(true);
        }}
      />

      <BookingModal
        target={bookingTarget}
        timeSlots={timeSlots}
        slotOverrides={slotOverrides}
        onClose={() => setBookingTarget(null)}
        onConfirmBooking={handleConfirmBooking}
        onOpenBookings={() => setBookingsOpen(true)}
      />

      <BookingsModal
        isOpen={bookingsOpen}
        onClose={() => setBookingsOpen(false)}
        bookings={bookings}
        onDeleteBooking={handleDeleteLocalBooking}
      />

      <SlotAdminModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        backendState={backendState}
        adminEmail={adminEmail}
        onAdminSignIn={handleAdminSignIn}
        onAdminSignOut={handleAdminSignOut}
        timeSlots={timeSlots}
        slotOverrides={slotOverrides}
        bookings={displayedAdminBookings}
        onSetSlotStatus={(dateIso, slotId, status) => {
          void handleSetSlotStatus(dateIso, slotId, status);
        }}
        onAddSlot={(period, timeRange) => {
          void handleAddSlot(period, timeRange);
        }}
        onUpdateSlot={(slotId, period, timeRange) => {
          void handleUpdateSlot(slotId, period, timeRange);
        }}
        onDeleteSlot={(slotId) => {
          void handleDeleteSlot(slotId);
        }}
        onDeleteBooking={(id, reopenSlot) => {
          void handleAdminDeleteBooking(id, reopenSlot);
        }}
        calendarConnected={calendarConnected}
        calendarConnecting={calendarConnecting}
        calendarUserEmail={calendarUserEmail}
        calendarAuthError={calendarAuthError}
        calendarEvents={calendarEvents}
        calendarLoadingEvents={calendarLoadingEvents}
        calendarEventsError={calendarEventsError}
        calendarNeedsReauth={calendarNeedsReauth}
        calendarAutoSync={calendarAutoSync}
        onCalendarConnect={() => {
          void handleCalendarConnect();
        }}
        onCalendarDisconnect={() => {
          void handleCalendarDisconnect();
        }}
        onCalendarRefreshEvents={() => {
          void refreshCalendarEvents();
        }}
        onCalendarToggleAutoSync={setCalendarAutoSync}
        onCalendarSyncSingle={handleCalendarSyncSingle}
        onCalendarSyncAll={handleCalendarSyncAll}
        onCalendarDeleteEvent={handleCalendarDeleteEvent}
        enrollments={adminEnrollments}
        enrollmentsLoading={enrollmentsLoading}
        enrollmentsSetupRequired={enrollmentsSetupRequired}
        enrollmentsError={enrollmentsError}
        onRefreshEnrollments={() => {
          if (adminEmail) {
            void refreshAdminEnrollments();
          }
        }}
        onUpdateEnrollmentStatus={handleUpdateEnrollmentStatus}
        onSaveEnrollmentNotes={handleSaveEnrollmentNotes}
        onDeleteEnrollment={handleDeleteEnrollment}
      />

      <InfoModal activeDoc={activeInfoDoc} onClose={() => setActiveInfoDoc(null)} />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-[var(--shadow-navy)] font-label text-label-sm whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
