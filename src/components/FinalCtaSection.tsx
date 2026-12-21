import { ArrowRight } from 'lucide-react';

export function FinalCtaSection() {
  return (
    <section id="booking-cta" className="pb-section lg:pb-section-lg px-gutter-md lg:px-gutter-xl">
      <div className="max-w-7xl mx-auto rounded-xl bg-light-primary text-light-on-primary p-gutter-xl lg:p-section flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-xl shadow-[var(--shadow-navy)]">
        <div className="max-w-2xl flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-primary text-balance">
            Stop Preparing Without a Plan.
          </h2>
          <p className="font-body text-body-lg text-light-primary-container text-pretty">
            Get the clarity, strategy, and guidance you need for your NEET journey.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md shrink-0">
          <a
            href="#services"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-surface text-light-primary font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span>Explore Mentorship Plans</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
