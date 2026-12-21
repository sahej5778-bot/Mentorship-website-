import { useEffect } from 'react';
import { CalendarPlus, Trash2, X } from 'lucide-react';
import { formatInr } from '../data/pricingConfig';
import { buildStudentAddToCalendarUrl } from '../lib/googleCalendarApi';
import { BookingRecord } from '../types/seatSprint';

interface BookingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookings: BookingRecord[];
  onDeleteBooking: (id: string) => void;
}

export function BookingsModal({
  isOpen,
  onClose,
  bookings,
  onDeleteBooking,
}: BookingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-primary/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl bg-light-surface border border-light-outline-variant shadow-[var(--shadow-flagship)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md bg-light-surface border-b border-light-outline-variant">
          <div>
            <h2
              id="bookings-modal-title"
              className="font-headline text-headline-md text-light-primary"
            >
              My Bookings
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Saved mentorship reservation requests submitted from this browser.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close My Bookings"
            onClick={onClose}
            className="w-9 h-9 rounded-md border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-gutter-lg flex flex-col gap-gutter-md">
          {bookings.length === 0 ? (
            <div className="p-gutter-xl rounded-lg border border-dashed border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
              <p className="font-title text-title-md text-light-primary">
                No mentorship requests yet
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant max-w-sm">
                Select any mentorship plan on the homepage and submit the booking form to review
                your reservation details here.
              </p>
              <a
                href="#services"
                onClick={onClose}
                className="mt-gutter-xs inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-secondary transition-colors"
              >
                Explore Mentorship Plans
              </a>
            </div>
          ) : (
            <ul className="flex flex-col gap-gutter-md">
              {bookings.map((booking) => (
                <li
                  key={booking.id}
                  className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-sm">
                    <div>
                      <p className="font-title text-title-md text-light-primary">
                        {booking.serviceTitle}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {booking.appointmentDateLabel
                          ? `${booking.appointmentDateLabel} · ${booking.preferredSlot}`
                          : `${booking.planDetail} · ${booking.preferredSlot}`}
                      </p>
                    </div>
                    <span className="self-start inline-flex items-center px-gutter-sm py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap">
                      {booking.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant text-body-sm font-body text-light-on-surface-variant">
                    <span>
                      {booking.studentName} · {booking.stage} ·{' '}
                      {booking.hasLaunchOffer && booking.regularAmountInr !== undefined && (
                        <span className="font-mono text-light-outline line-through mr-1.5 tabular-nums">
                          {formatInr(booking.regularAmountInr)}
                        </span>
                      )}
                      <span className="font-mono text-light-primary tabular-nums">
                        {booking.amountInr !== undefined
                          ? formatInr(booking.amountInr)
                          : booking.priceLabel}
                      </span>
                    </span>
                    <div className="flex items-center gap-gutter-sm">
                      {buildStudentAddToCalendarUrl(booking) && (
                        <a
                          href={buildStudentAddToCalendarUrl(booking)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-light-secondary hover:text-light-primary font-label text-label-sm"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add to Calendar</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteBooking(booking.id)}
                        className="inline-flex items-center gap-1 text-light-error hover:underline font-label text-label-sm cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                  {booking.testDetails && (
                    <p className="font-body text-body-sm text-light-primary bg-light-surface p-gutter-sm rounded-sm border border-light-outline-variant">
                      Test Details: {booking.testDetails}
                    </p>
                  )}
                  {booking.helpTopics && booking.helpTopics.length > 0 && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Focus areas: {booking.helpTopics.join(', ')}
                    </p>
                  )}
                  {booking.goal && (
                    <p className="font-body text-body-sm text-light-on-surface bg-light-surface p-gutter-sm rounded-sm border border-light-outline-variant">
                      Notes: {booking.goal}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
