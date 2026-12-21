import { useState } from 'react';
import {
  ArrowRight,
  Atom,
  BookOpen,
  Calendar,
  CheckCircle2,
  Dna,
  GraduationCap,
  Plus,
} from 'lucide-react';
import { ServiceId } from '../types/seatSprint';

interface HeroSectionProps {
  onChooseService: (serviceId: ServiceId) => void;
}

const HERO_SERVICE_LINKS: { number: string; title: string; subtitle: string; serviceId: ServiceId }[] = [
  {
    number: '01',
    title: 'Seven-Day Chat Mentorship',
    subtitle: 'One-time quick guidance',
    serviceId: 'chat-7d',
  },
  {
    number: '02',
    title: 'One-to-One Session',
    subtitle: 'Live 30 or 60 min call',
    serviceId: 'one-to-one',
  },
  {
    number: '03',
    title: 'Live NEET Test Analysis',
    subtitle: 'Mock error diagnostics',
    serviceId: 'test-analysis',
  },
  {
    number: '04',
    title: 'Long-Term Mentorship',
    subtitle: 'Monthly, yearly, or NEET 2027',
    serviceId: 'long-term',
  },
];

export function HeroSection({ onChooseService }: HeroSectionProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-light-surface via-light-surface-container-low/50 to-soft-blue/45 pt-section-sm pb-section lg:pt-section lg:pb-section-lg border-b border-light-outline-variant">
      {/* Slow-moving ambient navy & light-blue background gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 w-[460px] h-[460px] rounded-full bg-gradient-to-br from-electric/15 via-light-secondary/10 to-transparent blur-3xl animate-gradient-drift"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-[380px] h-[380px] rounded-full bg-gradient-to-tr from-light-primary/[0.08] via-light-surface-container to-transparent blur-3xl animate-gradient-drift-alt"
      />

      {/* 6 subtle floating educational & medical background elements (behind text & buttons) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute inset-0 overflow-hidden z-0"
      >
        <Plus
          strokeWidth={1.75}
          className="absolute top-14 left-[5%] w-6 h-6 text-light-secondary/[0.15] animate-float-depth-1"
        />
        <Dna
          strokeWidth={1.5}
          className="hidden lg:block absolute bottom-28 right-[4%] w-7 h-7 text-light-secondary/[0.14] animate-float-depth-2"
        />
        <Atom
          strokeWidth={1.5}
          className="absolute bottom-24 left-[44%] w-6 h-6 text-electric/[0.20] animate-float-depth-3"
        />
        <BookOpen
          strokeWidth={1.5}
          className="absolute top-20 right-[6%] w-6 h-6 text-light-primary/[0.12] animate-float-depth-4"
        />
        <span className="absolute top-[38%] left-[48%] w-2.5 h-2.5 rounded-full bg-electric/30 shadow-[0_0_12px_rgba(14,165,233,0.45)] animate-float-depth-5" />
        <span className="absolute top-[19%] left-[31%] w-2 h-2 rounded-full bg-light-secondary/25 shadow-[0_0_10px_rgba(0,99,152,0.35)] animate-float-depth-6" />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-light-outline-variant/60"
      />

      <div className="relative max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
        {/* Main Two-Column Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl lg:gap-12 items-center">
          {/* Hero Copy */}
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="animate-hero-in hero-delay-1 inline-flex items-center gap-gutter-sm self-start text-light-secondary">
              <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
              <span className="font-label text-label-sm tracking-wide">
                Flexible 1:1 &amp; Ongoing NEET Mentorship
              </span>
            </div>

            <h1 className="animate-hero-headline font-display text-display-lg-mobile lg:text-display-lg text-light-primary text-balance">
              Your NEET Journey. Your Strategy. Your Mentor.
            </h1>

            <p className="animate-hero-subtitle font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
              Personalized guidance, expert strategy, and structured accountability to help you
              prepare for NEET with clarity and confidence.
            </p>

            <div className="animate-hero-cta flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-xs">
              <a
                href="#services"
                className="group inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg shadow-sm hover:-translate-y-0.5 hover:bg-light-on-primary-container hover:shadow-[0_10px_22px_-6px_rgba(15,37,71,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric focus-visible:ring-offset-2 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap"
              >
                <span>Explore Mentorship Plans</span>
                <ArrowRight
                  className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>

              <button
                type="button"
                onClick={() => onChooseService('one-to-one')}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-light-surface text-light-primary border border-light-outline-variant font-label text-label-lg hover:-translate-y-0.5 hover:bg-light-surface-container-low hover:border-light-secondary/50 hover:shadow-[0_10px_20px_-8px_rgba(15,37,71,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric focus-visible:ring-offset-2 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
                <span>Book a One-to-One Session</span>
              </button>
            </div>

            {/* Subtle Value Reassurance Row */}
            <div className="animate-hero-in hero-delay-5 flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-sm pt-gutter-xs text-light-on-surface-variant">
              <div className="flex items-center gap-gutter-xs">
                <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                <span className="font-body text-body-sm">No mandatory monthly lock-in</span>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                <span className="font-body text-body-sm">Tailored to your syllabus stage</span>
              </div>
            </div>
          </div>

          {/* Right Column: Editorial Mentorship Visual */}
          <div className="animate-hero-in hero-delay-3 lg:col-span-6">
            <div className="group relative">
              {/* Subtle layered accent frame behind photograph */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -bottom-3 -right-3 inset-0 rounded-xl bg-light-surface-container border border-light-outline-variant/60 transition-transform duration-500 ease-out group-hover:translate-x-0.5 group-hover:translate-y-0.5"
              />
              <div className="relative overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-low shadow-[var(--shadow-workspace)] aspect-[4/3] transition-shadow duration-500 group-hover:shadow-[0_18px_40px_-10px_rgba(15,37,71,0.16)]">
                {!imageError ? (
                  <img
                    src="/src/assets/images/neet_mentorship_hero_1797857051626.jpg"
                    alt="One-on-one NEET mentor guiding a student through handwritten study notes and textbooks at a sunlit desk"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-gutter-md bg-gradient-to-br from-light-surface-container-low via-light-surface to-light-surface-container p-gutter-xl text-center">
                    <div className="w-14 h-14 rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center">
                      <GraduationCap className="w-7 h-7" aria-hidden="true" />
                    </div>
                    <p className="font-headline text-title-lg text-light-primary">
                      Dedicated 1:1 NEET Mentorship
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant max-w-xs">
                      Personal strategy sessions, mock test reviews, and ongoing accountability.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Full-Width Mentorship Services Strip */}
        <div className="animate-hero-in hero-delay-6 mt-section-sm pt-gutter-xl border-t border-light-outline-variant grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          {HERO_SERVICE_LINKS.map((item) => (
            <button
              key={item.serviceId}
              type="button"
              onClick={() => onChooseService(item.serviceId)}
              className="group flex items-start gap-gutter-md rounded-md p-gutter-xs -m-gutter-xs text-left hover:bg-light-surface-container-low/80 hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric cursor-pointer"
            >
              <span className="font-mono text-label-sm text-light-secondary tabular-nums pt-0.5 shrink-0">
                {item.number}
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-title text-title-md text-light-primary group-hover:text-light-secondary transition-colors">
                  {item.title}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {item.subtitle}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
