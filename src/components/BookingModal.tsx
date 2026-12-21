import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { TELEGRAM_INVITE_URL } from '../data/enrollmentConfig';
import { deriveSessionTimes } from '../lib/bookingTime';
import { buildStudentAddToCalendarUrl } from '../lib/googleCalendarApi';
import { LONG_TERM_PLANS, SERVICE_SUMMARY_DATA } from '../data/mentorshipData';
import {
  CHAT_7D_PRICING,
  CURRENCY_CODE,
  formatInr,
  LAUNCH_OFFER_CONFIG,
  ONE_TO_ONE_PRICING,
  TEST_ANALYSIS_PRICING,
} from '../data/pricingConfig';
import {
  formatSlotDisplay,
  getEffectiveSlotStatus,
  getUpcomingDates,
  HELP_TOPIC_OPTIONS,
  PREPARATION_STAGES,
} from '../data/slotConfig';
import {
  BookingRecord,
  BookingTarget,
  SlotOverridesMap,
  TimeSlotDefinition,
} from '../types/seatSprint';

interface BookingModalProps {
  target: BookingTarget | null;
  timeSlots: TimeSlotDefinition[];
  slotOverrides: SlotOverridesMap;
  onClose: () => void;
  onConfirmBooking: (
    record: Omit<BookingRecord, 'id' | 'createdAt' | 'status'>,
    dateIso?: string,
    slotId?: string
  ) => Promise<{
    ok: boolean;
    error?: string;
    errorCode?: string;
    bookingId?: string;
    privateLink?: string;
    syncedToMentorCalendar?: boolean;
  }>;
  onOpenBookings: (focusBookingId?: string) => void;
}

type ModalStep = 'schedule' | 'details' | 'confirmed';

export function BookingModal({
  target,
  timeSlots,
  slotOverrides,
  onClose,
  onConfirmBooking,
  onOpenBookings,
}: BookingModalProps) {
  const upcomingDates = useMemo(() => getUpcomingDates(6), []);
  const requiresSlot =
    target?.serviceId === 'one-to-one' || target?.serviceId === 'test-analysis';

  const [step, setStep] = useState<ModalStep>(requiresSlot ? 'schedule' : 'details');
  const [selectedDateIso, setSelectedDateIso] = useState<string>(upcomingDates[0]?.iso ?? '');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [stage, setStage] = useState<string>(PREPARATION_STAGES[1]);
  const [testDetails, setTestDetails] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [goalNote, setGoalNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'id' | 'link' | null>(null);
  const [confirmedSummary, setConfirmedSummary] = useState<{
    bookingId?: string;
    privateLink?: string;
    title: string;
    price: string;
    dateLabel?: string;
    slotLabel?: string;
    calendarUrl?: string | null;
    syncedToMentorCalendar?: boolean;
  } | null>(null);

  // Reset modal flow whenever a new service is opened
  useEffect(() => {
    if (!target) return;
    const needsSlot = target.serviceId === 'one-to-one' || target.serviceId === 'test-analysis';
    setStep(needsSlot ? 'schedule' : 'details');
    setSelectedDateIso(upcomingDates[0]?.iso ?? '');
    setSelectedSlotId('');
    setTestDetails('');
    setSelectedTopics([]);
    setGoalNote('');
    setErrorMsg(null);
    setIsSubmitting(false);
    setIsClosing(false);
    setCopiedKey(null);
    setConfirmedSummary(null);
  }, [target, upcomingDates]);

  const handleRequestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 170);
  };

  // Escape key & body scroll lock
  useEffect(() => {
    if (!target) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsClosing(true);
        window.setTimeout(() => {
          setIsClosing(false);
          onClose();
        }, 170);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [target, onClose]);

  if (!target) return null;

  // Derive exact selected plan details from centralized pricing config
  const getPlanInfo = () => {
    if (target.serviceId === 'chat-7d') {
      return {
        title: SERVICE_SUMMARY_DATA['chat-7d'].title,
        subtitle: 'Valid for 7 days from activation • One-time payment',
        priceLabel: formatInr(CHAT_7D_PRICING.priceAmountInr),
        regularPriceLabel: formatInr(CHAT_7D_PRICING.regularAmountInr),
        amountInr: CHAT_7D_PRICING.priceAmountInr,
        regularAmountInr: CHAT_7D_PRICING.regularAmountInr,
        hasLaunchOffer: true,
        planDetail: 'Valid for 7 days from activation',
        submitLabel: `Continue to Payment • ${formatInr(CHAT_7D_PRICING.priceAmountInr)}`,
      };
    }

    if (target.serviceId === 'one-to-one') {
      const dur = target.duration ?? '30';
      const opt = ONE_TO_ONE_PRICING[dur];
      return {
        title: `One-to-One Mentorship — ${dur} Minutes`,
        subtitle: `${opt.billingLabel} • Live 1:1 call`,
        priceLabel: formatInr(opt.priceAmountInr),
        regularPriceLabel: formatInr(opt.regularAmountInr),
        amountInr: opt.priceAmountInr,
        regularAmountInr: opt.regularAmountInr,
        hasLaunchOffer: true,
        planDetail: `${dur}-Minute Live Session`,
        submitLabel: `Continue to Payment • ${formatInr(opt.priceAmountInr)}`,
      };
    }

    if (target.serviceId === 'test-analysis') {
      return {
        title: SERVICE_SUMMARY_DATA['test-analysis'].title,
        subtitle: TEST_ANALYSIS_PRICING.billingLabel,
        priceLabel: formatInr(TEST_ANALYSIS_PRICING.priceAmountInr),
        regularPriceLabel: formatInr(TEST_ANALYSIS_PRICING.regularAmountInr),
        amountInr: TEST_ANALYSIS_PRICING.priceAmountInr,
        regularAmountInr: TEST_ANALYSIS_PRICING.regularAmountInr,
        hasLaunchOffer: true,
        planDetail: 'Live Diagnostic Analysis Session',
        submitLabel: `Continue to Payment • ${formatInr(TEST_ANALYSIS_PRICING.priceAmountInr)}`,
      };
    }

    const ltPlanId = target.ltPlanId ?? 'monthly';
    const plan = LONG_TERM_PLANS[ltPlanId];
    return {
      title: plan.title,
      subtitle: plan.summaryPayment,
      priceLabel: plan.summaryPrice,
      regularPriceLabel: undefined,
      amountInr: plan.priceAmountInr,
      regularAmountInr: undefined,
      hasLaunchOffer: false,
      planDetail: plan.validity,
      submitLabel: `Continue to Enrollment • ${formatInr(plan.priceAmountInr)}`,
    };
  };

  const planInfo = getPlanInfo();
  const activeDateObj = upcomingDates.find((d) => d.iso === selectedDateIso) ?? upcomingDates[0];
  const selectedSlotObj = timeSlots.find((s) => s.id === selectedSlotId);
  const selectedSlotEffectiveStatus = selectedSlotObj
    ? getEffectiveSlotStatus(selectedSlotObj, selectedDateIso, slotOverrides)
    : null;

  const groupedSlots = (['Morning', 'Afternoon', 'Evening'] as const).map((period) => ({
    period,
    slots: timeSlots.filter((s) => s.period === period),
  }));

  const availableCountForDate = timeSlots.filter(
    (s) => getEffectiveSlotStatus(s, selectedDateIso, slotOverrides) === 'available'
  ).length;

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic]
    );
  };

  const handleProceedToDetails = () => {
    if (!selectedSlotId || !selectedSlotObj) {
      setErrorMsg('Please select an available time slot to continue.');
      return;
    }
    if (selectedSlotEffectiveStatus !== 'available') {
      setErrorMsg('That slot is no longer available. Please pick another time slot.');
      setSelectedSlotId('');
      return;
    }
    setErrorMsg(null);
    setStep('details');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedWhatsapp = whatsapp.trim();

    if (!trimmedName || trimmedName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!trimmedWhatsapp || trimmedWhatsapp.replace(/\D/g, '').length < 8) {
      setErrorMsg('Please enter a valid WhatsApp number.');
      return;
    }
    if (requiresSlot) {
      if (!selectedSlotObj || !selectedSlotId) {
        setErrorMsg('Please choose an available time slot first.');
        setStep('schedule');
        return;
      }
      if (getEffectiveSlotStatus(selectedSlotObj, selectedDateIso, slotOverrides) !== 'available') {
        setErrorMsg('That time slot was just reserved. Please pick another available slot.');
        setSelectedSlotId('');
        setStep('schedule');
        return;
      }
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    const slotLabel = requiresSlot && selectedSlotObj ? formatSlotDisplay(selectedSlotObj) : 'No live slot required';

    const derivedTimes = deriveSessionTimes({
      serviceId: target.serviceId,
      serviceTitle: planInfo.title,
      planDetail: planInfo.planDetail,
      appointmentDate: requiresSlot ? selectedDateIso : undefined,
      preferredSlot: slotLabel,
    });

    try {
      const result = await onConfirmBooking(
        {
          serviceId: target.serviceId,
          serviceTitle: planInfo.title,
          planDetail: planInfo.planDetail,
          priceLabel: planInfo.priceLabel,
          amountInr: planInfo.amountInr,
          regularAmountInr: planInfo.regularAmountInr,
          currency: CURRENCY_CODE,
          hasLaunchOffer: planInfo.hasLaunchOffer,
          studentName: trimmedName,
          email: trimmedEmail,
          whatsapp: trimmedWhatsapp,
          stage,
          appointmentDate: requiresSlot ? selectedDateIso : undefined,
          appointmentDateLabel: requiresSlot ? activeDateObj?.fullLabel : undefined,
          slotId: requiresSlot ? selectedSlotId : undefined,
          preferredSlot: slotLabel,
          sessionStartTime: derivedTimes.sessionStartTime,
          sessionEndTime: derivedTimes.sessionEndTime,
          sessionDurationMinutes: derivedTimes.sessionDurationMinutes,
          testDetails: target.serviceId === 'test-analysis' ? testDetails.trim() : undefined,
          helpTopics: selectedTopics.length > 0 ? selectedTopics : undefined,
          goal: goalNote.trim(),
        },
        requiresSlot ? selectedDateIso : undefined,
        requiresSlot ? selectedSlotId : undefined
      );

      if (!result.ok) {
        setErrorMsg(result.error ?? 'Unable to confirm booking. Please try again.');
        if (requiresSlot && result.errorCode === 'SLOT_UNAVAILABLE') {
          setSelectedSlotId('');
          setStep('schedule');
        }
        return;
      }

      const draftForLink: BookingRecord = {
        id: result.bookingId ?? 'pending',
        serviceId: target.serviceId,
        serviceTitle: planInfo.title,
        planDetail: planInfo.planDetail,
        priceLabel: planInfo.priceLabel,
        amountInr: planInfo.amountInr,
        regularAmountInr: planInfo.regularAmountInr,
        currency: CURRENCY_CODE,
        hasLaunchOffer: planInfo.hasLaunchOffer,
        studentName: trimmedName,
        email: trimmedEmail,
        whatsapp: trimmedWhatsapp,
        stage,
        appointmentDate: requiresSlot ? selectedDateIso : undefined,
        appointmentDateLabel: requiresSlot ? activeDateObj?.fullLabel : undefined,
        slotId: requiresSlot ? selectedSlotId : undefined,
        preferredSlot: slotLabel,
        sessionStartTime: derivedTimes.sessionStartTime,
        sessionEndTime: derivedTimes.sessionEndTime,
        sessionDurationMinutes: derivedTimes.sessionDurationMinutes,
        testDetails: target.serviceId === 'test-analysis' ? testDetails.trim() : undefined,
        helpTopics: selectedTopics.length > 0 ? selectedTopics : undefined,
        goal: goalNote.trim(),
        createdAt: new Date().toISOString(),
        status: 'Pending',
      };

      setConfirmedSummary({
        bookingId: result.bookingId,
        privateLink: result.privateLink,
        title: planInfo.title,
        price: planInfo.priceLabel,
        dateLabel: requiresSlot ? activeDateObj?.fullLabel : undefined,
        slotLabel: requiresSlot ? slotLabel : undefined,
        calendarUrl: requiresSlot ? buildStudentAddToCalendarUrl(draftForLink) : null,
        syncedToMentorCalendar: Boolean(result.syncedToMentorCalendar),
      });
      setStep('confirmed');
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to save booking right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyConfirmed = (key: 'id' | 'link', value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2200);
  };

  return (
    <div
      className={`${
        isClosing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop'
      } fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-gutter-md bg-light-primary/65 backdrop-blur-[2px]`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={handleRequestClose}
    >
      <div
        className={`${
          isClosing ? 'animate-modal-panel-out' : 'animate-modal-panel'
        } w-full sm:max-w-2xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-xl bg-light-surface border border-light-outline-variant shadow-[var(--shadow-flagship)] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Plan Header (Auto-Recognized Service + Price) */}
        <div className="shrink-0 px-gutter-lg py-gutter-md bg-light-primary text-light-on-primary flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-1 min-w-0">
            {planInfo.hasLaunchOffer && (
              <span className="self-start inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-[11px] tracking-wide">
                {LAUNCH_OFFER_CONFIG.cardBadgeLabel}
              </span>
            )}
            <h2
              id="booking-modal-title"
              className="font-headline text-title-lg sm:text-headline-md text-light-on-primary leading-snug"
            >
              {planInfo.title}
            </h2>
            <p className="font-body text-body-sm text-light-primary-container">{planInfo.subtitle}</p>
          </div>

          <div className="flex items-start gap-gutter-md shrink-0">
            <div className="text-right">
              {planInfo.hasLaunchOffer && planInfo.regularPriceLabel && (
                <span className="block font-mono text-body-sm text-light-primary-container/80 line-through tabular-nums">
                  {planInfo.regularPriceLabel}
                </span>
              )}
              <span className="font-mono text-title-lg text-light-on-primary tabular-nums whitespace-nowrap">
                {planInfo.priceLabel}
              </span>
            </div>
            <button
              type="button"
              aria-label="Close booking popup"
              onClick={handleRequestClose}
              className="w-9 h-9 rounded-md bg-light-on-primary-container/70 border border-light-secondary text-light-on-primary flex items-center justify-center hover:bg-light-secondary active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Compact Progress Indicator */}
        {step !== 'confirmed' && (
          <div className="shrink-0 px-gutter-lg py-gutter-sm bg-light-surface-container-low border-b border-light-outline-variant flex items-center gap-gutter-md text-label-sm font-label">
            {requiresSlot ? (
              <>
                <button
                  type="button"
                  onClick={() => setStep('schedule')}
                  className={`inline-flex items-center gap-1.5 cursor-pointer ${
                    step === 'schedule' ? 'text-light-primary' : 'text-light-secondary'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center tabular-nums ${
                      step === 'schedule'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-success text-white'
                    }`}
                  >
                    1
                  </span>
                  <span>Date &amp; Slot</span>
                </button>
                <span className="h-px flex-1 bg-light-outline-variant max-w-[40px]" aria-hidden="true" />
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    step === 'details' ? 'text-light-primary' : 'text-light-outline'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center tabular-nums ${
                      step === 'details'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-variant text-light-on-surface-variant'
                    }`}
                  >
                    2
                  </span>
                  <span>Your Details</span>
                </span>
              </>
            ) : (
              <div className="flex items-center justify-between w-full gap-gutter-sm">
                <span className="inline-flex items-center gap-1.5 text-light-primary">
                  <span className="w-5 h-5 rounded-full text-[11px] flex items-center justify-center bg-light-primary text-light-on-primary tabular-nums">
                    1
                  </span>
                  <span>Student Details</span>
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {target.serviceId === 'chat-7d'
                    ? 'No appointment slot needed'
                    : 'Enrollment starts immediately'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-gutter-lg">
          {/* STEP 1 (Live Session Services Only): Date & Button-Based Time Slots */}
          {step === 'schedule' && requiresSlot && (
            <div className="flex flex-col gap-gutter-lg">
              {/* Appointment Dates */}
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs text-light-primary">
                  <Calendar className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
                  <h3 className="font-label text-label-lg">Select Appointment Date</h3>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-gutter-xs">
                  {upcomingDates.map((dateObj) => {
                    const isActive = selectedDateIso === dateObj.iso;
                    return (
                      <button
                        key={dateObj.iso}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setSelectedDateIso(dateObj.iso);
                          setSelectedSlotId('');
                          setErrorMsg(null);
                        }}
                        className={`px-gutter-xs py-gutter-sm rounded-md border text-center transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-light-primary border-light-primary text-light-on-primary shadow-sm'
                            : 'bg-light-surface border-light-outline-variant text-light-primary hover:bg-light-surface-container-low'
                        }`}
                      >
                        <span
                          className={`block font-label text-[11px] ${
                            isActive ? 'text-light-primary-container' : 'text-light-on-surface-variant'
                          }`}
                        >
                          {dateObj.weekday}
                        </span>
                        <span className="block font-title text-body-sm font-semibold tabular-nums">
                          {dateObj.dayLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Choose Your Preferred Time Slot */}
              <div className="flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs text-light-primary">
                    <Clock className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
                    <h3 className="font-label text-label-lg">Choose Your Preferred Time Slot</h3>
                  </div>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    {availableCountForDate} available
                  </span>
                </div>

                {timeSlots.length === 0 ? (
                  <div className="p-gutter-lg rounded-lg border border-dashed border-light-outline-variant text-center font-body text-body-sm text-light-on-surface-variant">
                    No time slots are configured yet. Please check back soon.
                  </div>
                ) : (
                  <div className="flex flex-col gap-gutter-md">
                    {groupedSlots
                      .filter((group) => group.slots.length > 0)
                      .map((group) => (
                        <div key={group.period} className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            {group.period}
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                            {group.slots.map((slot) => {
                              const status = getEffectiveSlotStatus(
                                slot,
                                selectedDateIso,
                                slotOverrides
                              );
                              const isSelected = selectedSlotId === slot.id && status === 'available';
                              const isDisabled = status !== 'available';

                              return (
                                <button
                                  key={slot.id}
                                  type="button"
                                  disabled={isDisabled}
                                  aria-pressed={isSelected}
                                  onClick={() => {
                                    setSelectedSlotId(slot.id);
                                    setErrorMsg(null);
                                  }}
                                  className={`px-gutter-md py-gutter-sm rounded-md border flex items-center justify-between gap-gutter-sm transition-colors text-left ${
                                    isSelected
                                      ? 'bg-light-primary border-light-primary text-light-on-primary shadow-sm cursor-pointer'
                                      : status === 'available'
                                        ? 'bg-light-surface border-light-outline-variant text-light-primary hover:border-light-primary hover:bg-light-surface-container-low cursor-pointer'
                                        : status === 'booked'
                                          ? 'bg-light-surface-container-low border-light-outline-variant text-light-outline cursor-not-allowed'
                                          : 'bg-light-surface-variant/70 border-light-outline-variant/70 text-light-outline cursor-not-allowed'
                                  }`}
                                >
                                  <span className="font-mono text-body-sm tabular-nums whitespace-nowrap">
                                    {slot.timeRange}
                                  </span>
                                  <span
                                    className={`font-label text-[11px] shrink-0 ${
                                      isSelected
                                        ? 'text-light-primary-container'
                                        : status === 'available'
                                          ? 'text-success'
                                          : 'text-light-outline'
                                    }`}
                                  >
                                    {status === 'booked'
                                      ? 'Booked'
                                      : status === 'unavailable'
                                        ? 'Unavailable'
                                        : isSelected
                                          ? 'Selected'
                                          : 'Available'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-gutter-sm px-gutter-md rounded-md bg-light-error-container text-light-on-error-container font-body text-body-sm"
                >
                  {errorMsg}
                </div>
              )}

              <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
                <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                  {selectedSlotObj
                    ? `${activeDateObj?.dayLabel} • ${formatSlotDisplay(selectedSlotObj)}`
                    : 'Pick an available slot to continue'}
                </span>
                <button
                  type="button"
                  onClick={handleProceedToDetails}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Next: Your Details</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 (Or Single Step for Chat & Long-Term): Student Details Form */}
          {step === 'details' && (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
              {/* Contextual Service Callout */}
              {target.serviceId === 'chat-7d' && (
                <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-start gap-gutter-sm">
                  <MessageCircle className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="font-body text-body-sm text-light-on-surface">
                    <span className="font-semibold text-light-primary">
                      7-Day Validity from Activation.
                    </span>{' '}
                    Direct 1:1 mentor chat during daily defined hours—no appointment slot required.
                  </div>
                </div>
              )}

              {requiresSlot && selectedSlotObj && (
                <div className="p-gutter-sm px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-primary">
                    <span className="font-semibold">{activeDateObj?.fullLabel}</span> ·{' '}
                    <span className="font-mono">{formatSlotDisplay(selectedSlotObj)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep('schedule')}
                    className="font-label text-label-sm text-light-secondary hover:text-light-primary cursor-pointer"
                  >
                    Change Slot
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-1">
                  <label htmlFor="modal-full-name" className="font-label text-label-sm text-light-primary">
                    Full Name
                  </label>
                  <input
                    id="modal-full-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="modal-email" className="font-label text-label-sm text-light-primary">
                    Email Address
                  </label>
                  <input
                    id="modal-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="modal-whatsapp" className="font-label text-label-sm text-light-primary">
                    WhatsApp Number
                  </label>
                  <input
                    id="modal-whatsapp"
                    type="tel"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="modal-stage" className="font-label text-label-sm text-light-primary">
                    Preparation Stage
                  </label>
                  <select
                    id="modal-stage"
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                    className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                  >
                    {PREPARATION_STAGES.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Service-Specific Field: Live NEET Test Analysis */}
              {target.serviceId === 'test-analysis' && (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="modal-test-details"
                    className="font-label text-label-sm text-light-primary"
                  >
                    Test Name &amp; Score / Test Details
                  </label>
                  <input
                    id="modal-test-details"
                    type="text"
                    value={testDetails}
                    onChange={(e) => setTestDetails(e.target.value)}
                    placeholder="e.g., Full Syllabus Mock #5 — 545/720 (Physics tough)"
                    className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                  />
                </div>
              )}

              {/* Optional: What do you need help with? */}
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-primary">
                  What do you need help with?{' '}
                  <span className="font-body text-light-on-surface-variant font-normal">
                    (Optional)
                  </span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {HELP_TOPIC_OPTIONS.map((topic) => {
                    const active = selectedTopics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTopic(topic)}
                        className={`px-gutter-sm py-1 rounded-full border font-label text-[12px] transition-colors cursor-pointer ${
                          active
                            ? 'bg-light-primary border-light-primary text-light-on-primary'
                            : 'bg-light-surface border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                        }`}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  id="modal-goal"
                  rows={2}
                  value={goalNote}
                  onChange={(e) => setGoalNote(e.target.value)}
                  placeholder="Share mock score, weak subjects, backlog, or specific mentorship goals..."
                  className="mt-1 px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-gutter-sm px-gutter-md rounded-md bg-light-error-container text-light-on-error-container font-body text-body-sm"
                >
                  {errorMsg}
                </div>
              )}

              <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  {requiresSlot && (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setStep('schedule');
                      }}
                      className="inline-flex items-center gap-1 px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant font-label text-label-sm text-light-primary hover:bg-light-surface-container-low cursor-pointer whitespace-nowrap"
                    >
                      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                      <span>Back</span>
                    </button>
                  )}
                  <span className="inline-flex items-center gap-1 font-body text-[12px] text-light-on-surface-variant">
                    <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
                    <span>No hidden fees</span>
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary active:scale-[0.98] transition-all cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap shrink-0 tabular-nums"
                >
                  {isSubmitting && (
                    <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                  )}
                  <span>{isSubmitting ? 'Saving Booking…' : planInfo.submitLabel}</span>
                  {!isSubmitting && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Confirmation */}
          {step === 'confirmed' && confirmedSummary && (
            <div className="animate-hero-in py-gutter-md flex flex-col items-center text-center gap-gutter-md">
              <div className="animate-success-pop w-14 h-14 rounded-full bg-success-container text-success flex items-center justify-center shadow-sm">
                <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-2 max-w-md">
                <h3 className="font-headline text-headline-md text-light-primary">
                  Your registration is successful! 🎉
                </h3>
                <p className="font-body text-body-md text-light-primary font-medium leading-relaxed">
                  Joining our private Telegram channel is mandatory to continue with your mentorship
                  onboarding.
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant leading-relaxed">
                  Please join the channel so I can personally contact you and guide you regarding
                  the next steps.
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Click the button below to join.
                </p>
              </div>

              <a
                href={TELEGRAM_INVITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors whitespace-nowrap shadow-[var(--shadow-navy)]"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Join Private Telegram Channel</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
              </a>

              <div className="w-full max-w-md p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant text-left flex flex-col gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-sm text-light-secondary">
                    {confirmedSummary.dateLabel && confirmedSummary.slotLabel
                      ? 'Reserved Slot & Plan'
                      : 'Selected Plan'}
                  </span>
                  <span className="font-title text-title-md text-light-primary">
                    {confirmedSummary.title} ·{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {confirmedSummary.price}
                    </span>
                  </span>
                  {confirmedSummary.dateLabel && confirmedSummary.slotLabel && (
                    <span className="font-mono text-body-sm text-light-on-surface-variant tabular-nums">
                      {confirmedSummary.dateLabel} · {confirmedSummary.slotLabel}
                    </span>
                  )}
                </div>

                {confirmedSummary.bookingId && (
                  <div className="pt-2 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block font-label text-[11px] text-light-on-surface-variant">
                        Booking ID
                      </span>
                      <span className="font-mono text-[12px] text-light-primary break-all">
                        {confirmedSummary.bookingId}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyConfirmed('id', confirmedSummary.bookingId!)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface text-light-primary font-label text-[11px] hover:bg-light-surface-container cursor-pointer shrink-0"
                    >
                      {copiedKey === 'id' ? (
                        <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedKey === 'id' ? 'Copied' : 'Copy ID'}</span>
                    </button>
                  </div>
                )}

                {confirmedSummary.privateLink && (
                  <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-1.5">
                    <p className="font-body text-[12px] text-light-on-surface-variant">
                      Save your private tracking link to check booking status or admin notes from any device.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopyConfirmed('link', confirmedSummary.privateLink!)}
                      className="self-start inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border border-light-secondary/40 bg-light-surface text-light-primary font-label text-[12px] hover:bg-light-secondary/10 cursor-pointer"
                    >
                      {copiedKey === 'link' ? (
                        <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                      )}
                      <span>
                        {copiedKey === 'link'
                          ? 'Private Tracking Link Copied'
                          : 'Copy Private Tracking Link'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {confirmedSummary.syncedToMentorCalendar && (
                <p className="font-label text-[12px] text-success">
                  Also added directly to the connected Google Calendar.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
                {confirmedSummary.calendarUrl && (
                  <a
                    href={confirmedSummary.calendarUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-gutter-lg py-gutter-sm rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-primary transition-colors whitespace-nowrap"
                  >
                    <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Add to Google Calendar</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const idToFocus = confirmedSummary.bookingId;
                    onClose();
                    onOpenBookings(idToFocus);
                  }}
                  className="px-gutter-lg py-gutter-sm rounded-md border border-light-primary text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors cursor-pointer whitespace-nowrap"
                >
                  View Booking Details
                </button>
                <button
                  type="button"
                  onClick={handleRequestClose}
                  className="px-gutter-lg py-gutter-sm rounded-md border border-light-outline-variant text-light-primary font-label text-label-lg hover:bg-light-surface-container-low active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
