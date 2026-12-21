import { Handshake, SlidersHorizontal, TrendingUp } from 'lucide-react';
import { getRevealClass, useScrollReveal } from '../hooks/useScrollReveal';

const STEPS = [
  {
    number: 'Step 1',
    icon: SlidersHorizontal,
    iconBg: 'bg-light-primary text-light-on-primary',
    title: 'Choose Your Mentorship Service',
    description:
      'Pick a one-time 1:1 consultation, a fixed-duration chat plan, or structured long-term mentorship based on your current need.',
  },
  {
    number: 'Step 2',
    icon: Handshake,
    iconBg: 'bg-light-secondary text-light-on-secondary',
    title: 'Connect With Your Mentor',
    description:
      'Share your current syllabus progress, recent mock scores, and key challenges so your mentor arrives prepared.',
  },
  {
    number: 'Step 3',
    icon: TrendingUp,
    iconBg: 'bg-success-container text-on-success-container',
    title: 'Get Your Personalized Strategy and Start Improving',
    description:
      'Leave with a clear, realistic study roadmap and ongoing accountability designed to turn effort into measurable progress.',
  },
];

const STEP_DELAYS = ['delay-75', 'delay-150', 'delay-300'];

export function HowItWorksSection() {
  const { ref: sectionRef, visible: isVisible } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={sectionRef}
      className="bg-light-surface-container-low py-section lg:py-section-lg border-b border-light-outline-variant"
    >
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
        <div className={`max-w-2xl mb-section-sm ${getRevealClass(isVisible)}`}>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary mb-gutter-sm text-balance">
            How Seat Sprint works
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
            Start getting structured guidance in three straightforward steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className={`service-card-hover flex flex-col gap-gutter-md p-gutter-lg rounded-lg bg-light-surface border border-light-outline-variant shadow-[var(--shadow-card)] ${getRevealClass(
                  isVisible,
                  STEP_DELAYS[index] ?? ''
                )}`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-11 h-11 rounded-md flex items-center justify-center ${step.iconBg}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-label-sm text-light-secondary">{step.number}</span>
                </div>
                <h3 className="font-title text-title-lg text-light-primary">{step.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
