import {
  ArrowDown,
  Award,
  CheckCircle2,
  LineChart,
  MessageCircle,
  Tag,
  TrendingUp,
  Video,
} from 'lucide-react';
import { COMPARISON_ROWS, LONG_TERM_PLANS } from '../data/mentorshipData';
import {
  CHAT_7D_PRICING,
  formatInr,
  getConfiguredLimitNote,
  LAUNCH_OFFER_CONFIG,
  ONE_TO_ONE_PRICING,
  TEST_ANALYSIS_PRICING,
} from '../data/pricingConfig';
import { DurationOption, LongTermPlanId, ServiceId } from '../types/seatSprint';
import { getRevealClass, useScrollReveal } from '../hooks/useScrollReveal';

interface ServicesSectionProps {
  selectedDuration: DurationOption;
  selectedLtPlan: LongTermPlanId;
  onSelectDuration: (dur: DurationOption) => void;
  onSelectLtPlan: (planId: LongTermPlanId) => void;
  onChooseService: (serviceId: ServiceId) => void;
}

export function ServicesSection({
  selectedDuration,
  selectedLtPlan,
  onSelectDuration,
  onSelectLtPlan,
  onChooseService,
}: ServicesSectionProps) {
  const activeLtPlan = LONG_TERM_PLANS[selectedLtPlan];
  const activeOneToOne = ONE_TO_ONE_PRICING[selectedDuration];
  const configuredLimitNote = getConfiguredLimitNote();
  const { ref: sectionRef, visible: isVisible } = useScrollReveal<HTMLElement>({ threshold: 0.06 });

  return (
    <section
      ref={sectionRef}
      id="services"
      className="bg-light-surface py-section lg:py-section-lg border-b border-light-outline-variant"
    >
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
        <div
          className={`flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg mb-gutter-xl ${getRevealClass(
            isVisible
          )}`}
        >
          <div className="max-w-2xl">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary mb-gutter-sm text-balance">
              Choose Your Mentorship
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Every student needs a different kind of guidance. Choose the mentorship that fits your
              preparation, goals, and budget.
            </p>
          </div>
          <a
            href="#compare-plans"
            className="font-label text-label-lg text-light-secondary hover:text-light-primary inline-flex items-center gap-gutter-xs shrink-0 whitespace-nowrap"
          >
            <span>Compare all options</span>
            <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </div>

        {/* Launch Offer Banner */}
        <div
          className={`mb-section-sm rounded-xl bg-light-primary text-light-on-primary border border-light-secondary/60 px-gutter-lg py-gutter-lg lg:px-gutter-xl lg:py-gutter-xl shadow-[var(--shadow-navy)] flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg ${getRevealClass(
            isVisible,
            'delay-75'
          )}`}
        >
          <div className="flex items-start gap-gutter-md max-w-3xl">
            <div className="w-11 h-11 rounded-md bg-light-secondary/90 text-light-on-secondary flex items-center justify-center shrink-0 mt-0.5">
              <Tag className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-headline text-headline-md text-light-on-primary tracking-tight">
                {LAUNCH_OFFER_CONFIG.heading}
              </h3>
              <p className="font-body text-body-md text-light-primary-container text-pretty">
                {LAUNCH_OFFER_CONFIG.description}
              </p>
              {configuredLimitNote && (
                <p className="font-label text-label-sm text-electric pt-1">{configuredLimitNote}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-gutter-md shrink-0 lg:pl-gutter-lg lg:border-l lg:border-light-secondary/60">
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-light-primary-container">
                Applies to 1:1, Chat &amp; Test Analysis
              </span>
              <span className="font-mono text-title-lg text-light-on-primary tabular-nums">
                From {formatInr(CHAT_7D_PRICING.priceAmountInr)}
              </span>
            </div>
          </div>
        </div>

        {/* 4 Service Cards */}
        <div
          id="pricing-preview"
          className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch mb-section-sm"
        >
          {/* 1. Seven-Day Chat Mentorship */}
          <article
            className={`service-card-hover flex flex-col justify-between gap-gutter-lg p-gutter-xl rounded-lg bg-light-surface border border-light-outline-variant shadow-[var(--shadow-card)] h-full ${getRevealClass(
              isVisible,
              'delay-100'
            )}`}
          >
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tracking-wide">
                    {LAUNCH_OFFER_CONFIG.cardBadgeLabel}
                  </span>
                  <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-secondary-container font-label text-label-sm">
                    One-time payment
                  </span>
                </div>
                <MessageCircle
                  className="w-5 h-5 text-light-secondary shrink-0"
                  aria-hidden="true"
                />
              </div>
              <div>
                <h3 className="font-headline text-headline-md text-light-primary mb-gutter-xs">
                  Seven-Day Chat Mentorship
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  A short-term mentorship option for students who need personalized guidance without
                  committing to a monthly plan.
                </p>
              </div>
              <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
                <p className="font-label text-label-sm text-light-primary mb-gutter-xs">Best for</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Quick guidance, doubt discussion, study planning, or overcoming a specific
                  preparation problem.
                </p>
              </div>
              <ul className="flex flex-col gap-gutter-sm">
                <li className="flex items-start gap-gutter-sm">
                  <CheckCircle2
                    className="w-4 h-4 text-success shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">
                    Valid for 7 days from activation
                  </span>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <CheckCircle2
                    className="w-4 h-4 text-success shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">
                    Direct 1:1 chat with your mentor for NEET guidance
                  </span>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <CheckCircle2
                    className="w-4 h-4 text-success shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">
                    Daily chat availability during defined hours
                  </span>
                </li>
              </ul>
            </div>
            <footer className="pt-gutter-md border-t border-light-outline-variant flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-secondary">
                  {LAUNCH_OFFER_CONFIG.subtleOfferLabel}
                </span>
                <div className="flex items-baseline gap-gutter-sm">
                  <span className="font-mono text-body-md text-light-outline line-through tabular-nums">
                    {formatInr(CHAT_7D_PRICING.regularAmountInr)}
                  </span>
                  <span className="font-mono text-headline-md text-light-primary tabular-nums">
                    {formatInr(CHAT_7D_PRICING.priceAmountInr)}
                  </span>
                  <span className="text-body-sm text-light-on-surface-variant font-body">
                    {CHAT_7D_PRICING.unitLabel}
                  </span>
                </div>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {CHAT_7D_PRICING.billingLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onChooseService('chat-7d')}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-md bg-light-surface text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low hover:border-light-secondary/60 active:scale-[0.98] transition-all duration-state-change text-center whitespace-nowrap cursor-pointer"
              >
                {CHAT_7D_PRICING.ctaLabel}
              </button>
            </footer>
          </article>

          {/* 2. One-to-One Mentorship Session (30 Mins / 60 Mins) */}
          <article
            className={`service-card-hover flex flex-col justify-between gap-gutter-lg p-gutter-xl rounded-lg bg-light-surface border border-light-outline-variant shadow-[var(--shadow-card)] h-full ${getRevealClass(
              isVisible,
              'delay-150'
            )}`}
          >
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tracking-wide">
                    {LAUNCH_OFFER_CONFIG.cardBadgeLabel}
                  </span>
                  <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-secondary-container font-label text-label-sm">
                    Per session
                  </span>
                </div>
                <Video className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-headline text-headline-md text-light-primary mb-gutter-xs">
                  One-to-One Mentorship Session
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  A personal live session for students who want direct expert guidance on strategy,
                  time management, or preparation hurdles.
                </p>
              </div>

              {/* Duration Selector */}
              <div className="p-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant">
                <p className="font-label text-label-sm text-light-primary mb-gutter-xs">
                  Choose session duration
                </p>
                <div
                  className="grid grid-cols-2 gap-gutter-sm"
                  role="group"
                  aria-label="One-to-One Session Duration"
                >
                  {(['30', '60'] as DurationOption[]).map((dur) => {
                    const option = ONE_TO_ONE_PRICING[dur];
                    const isActive = selectedDuration === dur;
                    return (
                      <button
                        key={dur}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onSelectDuration(dur)}
                        className={`px-gutter-md py-gutter-sm rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          isActive
                            ? 'bg-light-primary text-light-on-primary'
                            : 'bg-light-surface text-light-primary border border-light-outline-variant hover:bg-light-surface-container'
                        }`}
                      >
                        <span>{dur} Mins</span>
                        <span
                          className={`font-mono text-[11px] line-through tabular-nums ${
                            isActive ? 'text-light-primary-container/80' : 'text-light-outline'
                          }`}
                        >
                          {formatInr(option.regularAmountInr)}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatInr(option.priceAmountInr)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <ul className="flex flex-col gap-gutter-sm">
                <li className="flex items-start gap-gutter-sm">
                  <CheckCircle2
                    className="w-4 h-4 text-success shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">
                    Live one-to-one interaction with the mentor
                  </span>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <CheckCircle2
                    className="w-4 h-4 text-success shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">
                    Personalized NEET strategy &amp; study guidance
                  </span>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <CheckCircle2
                    className="w-4 h-4 text-success shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">
                    Focused discussion of individual problems &amp; time management
                  </span>
                </li>
              </ul>
            </div>
            <footer className="pt-gutter-md border-t border-light-outline-variant flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-secondary">
                  {LAUNCH_OFFER_CONFIG.subtleOfferLabel}
                </span>
                <div className="flex items-baseline gap-gutter-sm">
                  <span className="font-mono text-body-md text-light-outline line-through tabular-nums">
                    {formatInr(activeOneToOne.regularAmountInr)}
                  </span>
                  <span className="font-mono text-headline-md text-light-primary tabular-nums">
                    {formatInr(activeOneToOne.priceAmountInr)}
                  </span>
                  <span className="text-body-sm text-light-on-surface-variant font-body">
                    {activeOneToOne.unitLabel}
                  </span>
                </div>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {activeOneToOne.billingLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onChooseService('one-to-one')}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-primary hover:shadow-sm active:scale-[0.98] transition-all duration-state-change text-center whitespace-nowrap cursor-pointer"
              >
                {activeOneToOne.ctaLabel}
              </button>
            </footer>
          </article>

          {/* 3. Live NEET Test Analysis (Distinct Diagnostic Accent) */}
          <article
            className={`service-card-hover flex flex-col justify-between gap-gutter-lg p-gutter-xl rounded-lg bg-light-surface-container-low border-2 border-light-secondary shadow-[var(--shadow-card)] h-full ${getRevealClass(
              isVisible,
              'delay-200'
            )}`}
          >
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tracking-wide">
                    {LAUNCH_OFFER_CONFIG.cardBadgeLabel}
                  </span>
                  <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-secondary text-light-on-secondary font-label text-label-sm">
                    Performance Audit
                  </span>
                </div>
                <LineChart className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-headline text-headline-md text-light-primary mb-gutter-xs">
                  Live NEET Test Analysis
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  A dedicated live mentorship session focused on diagnosing your NEET mock test
                  performance and turning lost marks into gains.
                </p>
              </div>
              <div className="p-gutter-md rounded-md bg-light-surface border border-light-outline-variant flex items-center gap-gutter-md">
                <div className="w-9 h-9 rounded-md bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" aria-hidden="true" />
                </div>
                <p className="font-body text-body-sm text-light-on-surface">
                  Share your test scorecard beforehand and leave with a concrete improvement plan
                  for your next mock test.
                </p>
              </div>
              <ul className="flex flex-col gap-gutter-sm">
                <li className="flex items-start gap-gutter-sm">
                  <CheckCircle2
                    className="w-4 h-4 text-success shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">
                    Detailed analysis of mistakes, weak areas, and lost marks
                  </span>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <CheckCircle2
                    className="w-4 h-4 text-success shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">
                    Identify conceptual gaps, silly mistakes &amp; time-management leaks
                  </span>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <CheckCircle2
                    className="w-4 h-4 text-success shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">
                    Live online call + actionable next-test improvement plan
                  </span>
                </li>
              </ul>
            </div>
            <footer className="pt-gutter-md border-t border-light-outline-variant flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-secondary">
                  {LAUNCH_OFFER_CONFIG.subtleOfferLabel}
                </span>
                <div className="flex items-baseline gap-gutter-sm">
                  <span className="font-mono text-body-md text-light-outline line-through tabular-nums">
                    {formatInr(TEST_ANALYSIS_PRICING.regularAmountInr)}
                  </span>
                  <span className="font-mono text-headline-md text-light-primary tabular-nums">
                    {formatInr(TEST_ANALYSIS_PRICING.priceAmountInr)}
                  </span>
                  <span className="text-body-sm text-light-on-surface-variant font-body">
                    {TEST_ANALYSIS_PRICING.unitLabel}
                  </span>
                </div>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {TEST_ANALYSIS_PRICING.billingLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onChooseService('test-analysis')}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-primary hover:shadow-sm active:scale-[0.98] transition-all duration-state-change text-center whitespace-nowrap cursor-pointer"
              >
                {TEST_ANALYSIS_PRICING.ctaLabel}
              </button>
            </footer>
          </article>

          {/* 4. Long-Term NEET Mentorship Plans (Standard Pricing — No Launch Discount) */}
          <article
            className={`service-card-hover-dark flex flex-col justify-between gap-gutter-lg p-gutter-xl rounded-lg bg-light-primary text-light-on-primary shadow-[var(--shadow-flagship)] ring-2 ring-electric h-full ${getRevealClass(
              isVisible,
              'delay-300'
            )}`}
          >
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary text-light-on-secondary font-label text-label-sm">
                  Comprehensive Mentorship
                </span>
                <Award className="w-5 h-5 text-electric shrink-0" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-headline text-headline-md text-light-on-primary mb-gutter-xs">
                  Long-Term NEET Mentorship Plans
                </h3>
                <p className="font-body text-body-md text-light-primary-container">
                  For students who want consistent mentorship, structured planning, and
                  accountability throughout their preparation.
                </p>
              </div>

              {/* 3 Selectable Payment Options */}
              <div className="p-gutter-sm rounded-md bg-light-on-primary-container border border-light-secondary">
                <p className="font-label text-label-sm text-light-primary-container mb-gutter-xs">
                  Select payment plan
                </p>
                <div
                  className="grid grid-cols-3 gap-gutter-xs"
                  role="group"
                  aria-label="Long-Term Mentorship Payment Options"
                >
                  {(Object.keys(LONG_TERM_PLANS) as LongTermPlanId[]).map((planKey) => {
                    const plan = LONG_TERM_PLANS[planKey];
                    const isActive = selectedLtPlan === planKey;
                    return (
                      <button
                        key={planKey}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onSelectLtPlan(planKey)}
                        className={`px-gutter-sm py-gutter-sm rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer flex flex-col items-center gap-0.5 ${
                          isActive
                            ? 'bg-light-surface text-light-primary'
                            : 'bg-light-primary text-light-on-primary border border-light-secondary hover:bg-light-secondary'
                        }`}
                      >
                        <span className="whitespace-nowrap">{plan.buttonLabel}</span>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive ? 'text-light-secondary' : 'text-light-primary-container'
                          }`}
                        >
                          {plan.priceAmount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Plan Details */}
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-headline text-title-md text-light-on-primary">
                    {activeLtPlan.title}
                  </span>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary text-light-on-secondary font-label text-label-sm whitespace-nowrap">
                    {activeLtPlan.validity}
                  </span>
                </div>
                <ul className="flex flex-col gap-gutter-sm">
                  {activeLtPlan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-gutter-sm">
                      <CheckCircle2
                        className="w-4 h-4 text-electric shrink-0 mt-1"
                        aria-hidden="true"
                      />
                      <span className="font-body text-body-sm text-light-on-primary">
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <footer className="pt-gutter-md border-t border-light-secondary flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-0.5">
                <div className="flex flex-wrap items-baseline gap-x-1.5">
                  <span className="font-mono text-headline-md text-light-on-primary tabular-nums">
                    {activeLtPlan.priceAmount}
                  </span>
                  <span className="text-body-sm text-light-primary-container font-body">
                    {activeLtPlan.priceUnit}
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-primary-container max-w-[260px]">
                  {activeLtPlan.billing}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChooseService('long-term')}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-md bg-light-surface text-light-primary font-label text-label-lg hover:bg-light-surface-container hover:shadow-sm active:scale-[0.98] transition-all duration-state-change text-center whitespace-nowrap shrink-0 cursor-pointer"
              >
                {activeLtPlan.ctaLabel}
              </button>
            </footer>
          </article>
        </div>

        {/* Comparison Section */}
        <div
          id="compare-plans"
          className={`rounded-xl bg-light-surface-container-low border border-light-outline-variant p-gutter-lg lg:p-gutter-xl ${getRevealClass(
            isVisible,
            'delay-300'
          )}`}
        >
          <div className="mb-gutter-lg">
            <h3 className="font-headline text-headline-md text-light-primary mb-gutter-xs">
              Compare all mentorship options
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              See how each service differs by format, payment type, and preparation focus.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-light-outline-variant">
                  <th className="py-gutter-md pr-gutter-md font-label text-label-sm text-light-on-surface-variant">
                    Mentorship Option
                  </th>
                  <th className="py-gutter-md px-gutter-md font-label text-label-sm text-light-on-surface-variant">
                    Format
                  </th>
                  <th className="py-gutter-md px-gutter-md font-label text-label-sm text-light-on-surface-variant">
                    Payment Type
                  </th>
                  <th className="py-gutter-md px-gutter-md font-label text-label-sm text-light-on-surface-variant">
                    Primary Focus
                  </th>
                  <th className="py-gutter-md pl-gutter-md font-label text-label-sm text-light-on-surface-variant text-right">
                    Price
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.option} className={row.highlighted ? 'bg-light-surface' : undefined}>
                    <td className="py-gutter-md pr-gutter-md font-title text-title-md text-light-primary">
                      {row.option}
                    </td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-sm text-light-on-surface">
                      {row.format}
                    </td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-sm text-light-on-surface">
                      {row.paymentType}
                    </td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-sm text-light-on-surface-variant">
                      {row.primaryFocus}
                    </td>
                    <td className="py-gutter-md pl-gutter-md font-mono text-mono-md text-light-primary text-right tabular-nums whitespace-nowrap">
                      {row.hasLaunchOffer && row.regularPrice && (
                        <span className="mr-2 text-body-sm text-light-outline line-through">
                          {row.regularPrice}
                        </span>
                      )}
                      <span>{row.price}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
