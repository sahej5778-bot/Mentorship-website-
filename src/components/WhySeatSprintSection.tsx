import { BadgeCheck, CheckCircle2, X } from 'lucide-react';
import {
  GENERIC_ADVICE_POINTS,
  SEAT_SPRINT_ADVICE_POINTS,
  WHY_CHECK_POINTS,
} from '../data/mentorshipData';
import { getRevealClass, useScrollReveal } from '../hooks/useScrollReveal';

export function WhySeatSprintSection() {
  const { ref: sectionRef, visible: isVisible } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={sectionRef}
      id="why-seat-sprint"
      className="bg-light-surface py-section lg:py-section-lg border-b border-light-outline-variant"
    >
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className={`lg:col-span-5 flex flex-col gap-gutter-md ${getRevealClass(isVisible)}`}>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary text-balance">
              Why Seat Sprint instead of generic advice?
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Generic YouTube timetables ignore where you actually stand today. Seat Sprint focuses
              on practical, individualized execution.
            </p>
            <ul className="flex flex-col gap-gutter-md pt-gutter-sm">
              {WHY_CHECK_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-gutter-sm">
                  <CheckCircle2
                    className="w-5 h-5 text-success shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-md text-light-on-surface">{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Comparison Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div
              className={`p-gutter-lg rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-md ${getRevealClass(
                isVisible,
                'delay-150'
              )}`}
            >
              <div className="flex items-center gap-gutter-sm">
                <X className="w-5 h-5 text-light-outline shrink-0" aria-hidden="true" />
                <h3 className="font-headline text-title-md text-light-on-surface-variant">
                  Generic Coaching Advice
                </h3>
              </div>
              <ul className="flex flex-col gap-gutter-md">
                {GENERIC_ADVICE_POINTS.map((point, index) => (
                  <li
                    key={point}
                    className={`font-body text-body-sm text-light-on-surface-variant ${
                      index < GENERIC_ADVICE_POINTS.length - 1
                        ? 'pb-gutter-sm border-b border-light-outline-variant'
                        : ''
                    }`}
                  >
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div
              className={`service-card-hover p-gutter-lg rounded-lg bg-light-surface border-2 border-light-primary shadow-[var(--shadow-workspace)] flex flex-col gap-gutter-md ${getRevealClass(
                isVisible,
                'delay-200'
              )}`}
            >
              <div className="flex items-center gap-gutter-sm">
                <BadgeCheck className="w-5 h-5 text-success shrink-0" aria-hidden="true" />
                <h3 className="font-headline text-title-md text-light-primary">
                  Seat Sprint Mentorship
                </h3>
              </div>
              <ul className="flex flex-col gap-gutter-md">
                {SEAT_SPRINT_ADVICE_POINTS.map((point, index) => (
                  <li
                    key={point}
                    className={`font-body text-body-sm text-light-on-surface ${
                      index < SEAT_SPRINT_ADVICE_POINTS.length - 1
                        ? 'pb-gutter-sm border-b border-light-outline-variant'
                        : ''
                    }`}
                  >
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
