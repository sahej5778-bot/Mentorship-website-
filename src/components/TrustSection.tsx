import { CalendarCheck, GraduationCap, LineChart, MessageSquare, Route } from 'lucide-react';
import { getRevealClass, useScrollReveal } from '../hooks/useScrollReveal';

const BENEFITS = [
  {
    id: 'strategy',
    colSpan: 'md:col-span-3',
    icon: Route,
    title: 'Personalized Study Strategy',
    subtitle: 'Subject-wise prioritization',
    body: 'Every aspirant has different backlogs and strong chapters. Your plan is built around your actual syllabus status, not a rigid one-size-fits-all calendar.',
  },
  {
    id: 'guidance',
    colSpan: 'md:col-span-3',
    icon: GraduationCap,
    title: 'Expert Academic Guidance',
    subtitle: 'Clarity on resources & approach',
    body: 'Stop second-guessing which books, question banks, or revision cycles to follow. Get clear, practical academic direction from mentors who know the NEET pattern.',
  },
  {
    id: 'accountability',
    colSpan: 'md:col-span-2',
    icon: CalendarCheck,
    title: 'Study Plan & Accountability',
    subtitle: 'Consistent weekly execution',
    body: 'Break long-term syllabus goals into realistic daily and weekly targets with regular check-ins to keep momentum steady.',
  },
  {
    id: 'analysis',
    colSpan: 'md:col-span-2',
    icon: LineChart,
    title: 'Test Performance Analysis',
    subtitle: 'Error & timing diagnostics',
    body: 'Diagnose whether lost marks come from conceptual gaps, silly mistakes, or poor paper-attempting order.',
  },
  {
    id: 'access',
    colSpan: 'md:col-span-2',
    icon: MessageSquare,
    title: 'One-to-One Mentor Access',
    subtitle: 'Direct personal support',
    body: 'Connect directly for 1:1 sessions or ongoing chat mentorship without committing to expensive full-time coaching.',
  },
];

const STAGGER_DELAYS = ['delay-75', 'delay-150', 'delay-200', 'delay-300', 'delay-300'];

export function TrustSection() {
  const { ref: sectionRef, visible: isVisible } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={sectionRef}
      className="bg-light-surface-container-low py-section lg:py-section-lg border-b border-light-outline-variant"
    >
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
        <div className={`max-w-2xl mb-section-sm ${getRevealClass(isVisible)}`}>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary mb-gutter-sm text-balance">
            Built around what actually moves your NEET score
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
            Skip generic mass-batch advice. Get structured academic direction tailored to your
            strengths, backlogs, and exam timeline.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-gutter-lg items-stretch">
          {BENEFITS.map((benefit, index) => {
            const Icon = benefit.icon;
            return (
              <article
                key={benefit.id}
                className={`${benefit.colSpan} service-card-hover flex flex-col gap-gutter-md p-gutter-lg rounded-lg bg-light-surface border border-light-outline-variant shadow-[var(--shadow-card)] h-full ${getRevealClass(
                  isVisible,
                  STAGGER_DELAYS[index] ?? ''
                )}`}
              >
                <header className="flex items-start gap-gutter-md">
                  <div className="w-10 h-10 rounded-md bg-light-surface-container flex items-center justify-center text-light-secondary shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-title text-title-lg text-light-primary">{benefit.title}</h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {benefit.subtitle}
                    </p>
                  </div>
                </header>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {benefit.body}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
