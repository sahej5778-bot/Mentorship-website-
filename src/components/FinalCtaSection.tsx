import { ArrowRight } from 'lucide-react';
import { getRevealClass, useScrollReveal } from '../hooks/useScrollReveal';

export function FinalCtaSection() {
  const { ref: sectionRef, visible: isVisible } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={sectionRef}
      id="booking-cta"
      className="pb-section lg:pb-section-lg px-gutter-md lg:px-gutter-xl"
    >
      <div
        className={`relative overflow-hidden max-w-7xl mx-auto rounded-xl bg-gradient-to-br from-light-primary via-[#122E58] to-[#0B3361] text-light-on-primary p-gutter-xl lg:p-section flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-xl shadow-[var(--shadow-navy)] ${getRevealClass(
          isVisible
        )}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-electric/15 blur-3xl animate-gradient-drift"
        />
        <div className="relative max-w-2xl flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-primary text-balance">
            Stop Preparing Without a Plan.
          </h2>
          <p className="font-body text-body-lg text-light-primary-container text-pretty">
            Get the clarity, strategy, and guidance you need for your NEET journey.
          </p>
        </div>
        <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md shrink-0">
          <a
            href="#services"
            className="group inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-surface text-light-primary font-label text-label-lg hover:bg-light-surface-container hover:shadow-md active:scale-[0.98] transition-all duration-state-change whitespace-nowrap"
          >
            <span>Explore Mentorship Plans</span>
            <ArrowRight
              className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </section>
  );
}
