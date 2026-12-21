
import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  TrendingUp,
} from 'lucide-react';
import {
  ACADEMIC_TIMELINE,
  MENTOR_ACHIEVEMENTS,
  MENTOR_CTA,
  MENTOR_DISCLOSURE,
  MENTOR_PROFILE,
  PHILOSOPHY_SECTION,
  STUDENT_HIGHLIGHT,
  WHY_STARTED_SEAT_SPRINT,
} from '../data/mentorData';
import { getRevealClass, useScrollReveal } from '../hooks/useScrollReveal';

export function AboutMentorSection() {
  const { ref: sectionRef, visible: isVisible } = useScrollReveal<HTMLElement>({ threshold: 0.08 });

  const revealClass = (delayClass = '') => getRevealClass(isVisible, delayClass);

  return (
    <section
      ref={sectionRef}
      id="about-mentor"
      className="relative overflow-hidden bg-gradient-to-b from-light-surface via-light-surface-container-low to-soft-blue/70 py-section lg:py-section-lg border-b border-light-outline-variant"
    >
      {/* Subtle Decorative Ambient Navy & Light-Blue Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-electric/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-32 w-[28rem] h-[28rem] rounded-full bg-light-primary/[0.06] blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl flex flex-col gap-section-sm">
        {/* Section Header */}
        <div className={`max-w-3xl flex flex-col gap-gutter-sm ${revealClass()}`}>
          <div className="inline-flex items-center gap-gutter-sm self-start text-light-secondary">
            <span
              className="h-[2px] w-8 rounded-full bg-gradient-to-r from-light-primary via-light-secondary to-electric"
              aria-hidden="true"
            />
            <span className="font-label text-label-sm tracking-widest uppercase">
              {MENTOR_PROFILE.sectionLabel}
            </span>
          </div>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary tracking-tight text-balance">
            {MENTOR_PROFILE.headline}
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant leading-relaxed text-pretty">
            {MENTOR_PROFILE.supportingHeadline}
          </p>
        </div>

        {/* Profile Split: Premium Mentor Portrait Card + Personal Introduction */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl lg:gap-10 items-stretch">
          {/* Premium Mentor Profile Card */}
          <div className={`lg:col-span-4 flex flex-col gap-gutter-sm ${revealClass('delay-100')}`}>
            <div className="group relative flex-1 flex flex-col">
              {/* Soft Refined Ambient Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 rounded-[26px] bg-gradient-to-br from-light-primary/20 via-light-secondary/15 to-electric/25 blur-2xl opacity-65 transition-opacity duration-500 ease-out group-hover:opacity-95"
              />

              {/* Layered Offset Accent Frame */}
              <div
                aria-hidden="true"
                className="hidden sm:block pointer-events-none absolute -bottom-2.5 -right-2.5 inset-0 rounded-2xl bg-gradient-to-br from-light-primary/10 via-light-secondary/12 to-electric/20 border border-light-secondary/20 transition-transform duration-500 ease-out group-hover:translate-x-0.5 group-hover:translate-y-0.5"
              />

              {/* Gradient-Bordered Portrait Card */}
              <div className="relative flex-1 flex flex-col p-[1.5px] rounded-2xl bg-gradient-to-br from-light-primary via-light-secondary/80 to-electric/80 shadow-[0_18px_46px_-14px_rgba(15,37,71,0.22),0_0_26px_-8px_rgba(14,165,233,0.24)] transition-all duration-500 ease-out group-hover:-translate-y-1 group-hover:shadow-[0_24px_56px_-14px_rgba(15,37,71,0.28),0_0_36px_-6px_rgba(14,165,233,0.34)]">
                <div className="flex-1 flex flex-col overflow-hidden rounded-[14.5px] bg-white">
                  {/* Photo Surface — Exact 3:4 mentor photograph permanently displayed edge-to-edge */}
                  <div className="relative aspect-[3/4] flex-1 bg-white overflow-hidden">
                    <img
                      src={MENTOR_PROFILE.defaultPhotoUrl ?? '/assets/aistudio/IMG-20261106-WA0024_ec656e09.jpg'}
                      alt={`${MENTOR_PROFILE.name}, ${MENTOR_PROFILE.position}`}
                      className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.025] motion-reduce:transition-none motion-reduce:group-hover:scale-100 select-none"
                    />
                  </div>

                  {/* Unified Mentor Identity Footer */}
                  <div className="relative bg-gradient-to-b from-light-surface to-light-surface-container-low border-t border-light-outline-variant/70 px-gutter-md sm:px-gutter-lg py-gutter-md">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-light-primary via-light-secondary to-electric opacity-80"
                    />
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <h3 className="font-headline text-title-lg text-light-primary leading-snug">
                        {MENTOR_PROFILE.name}
                      </h3>
                      <p className="font-label text-label-sm text-light-secondary">
                        {MENTOR_PROFILE.position}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant leading-snug pt-0.5">
                        {MENTOR_PROFILE.college}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Personal Introduction */}
          <div
            className={`lg:col-span-8 relative overflow-hidden rounded-2xl bg-light-surface border border-light-outline-variant/85 shadow-[0_14px_38px_-14px_rgba(15,37,71,0.12)] flex flex-col justify-between ${revealClass(
              'delay-200'
            )}`}
          >
            {/* Top Navy & Light-Blue Gradient Accent Bar */}
            <div
              aria-hidden="true"
              className="h-1 w-full bg-gradient-to-r from-light-primary via-light-secondary to-electric"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-soft-blue blur-2xl"
            />

            <div className="relative p-gutter-lg sm:p-gutter-xl lg:p-10 flex flex-col gap-gutter-lg h-full">
              <div className="flex items-center gap-gutter-sm pb-gutter-md border-b border-light-outline-variant/80">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-light-primary to-light-secondary text-light-on-primary flex items-center justify-center shadow-sm shrink-0">
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-headline text-headline-md text-light-primary">
                  Personal Introduction
                </h3>
              </div>

              <div className="flex flex-col gap-gutter-md lg:gap-5 flex-1 justify-center">
                {MENTOR_PROFILE.introductionParagraphs.map((paragraph, idx) => (
                  <p
                    key={paragraph}
                    className={`font-body leading-relaxed text-pretty ${
                      idx === 0
                        ? 'text-body-lg text-light-primary font-medium'
                        : 'text-body-md text-light-on-surface-variant'
                    }`}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Academic Achievements Grid */}
        <div className={`flex flex-col gap-gutter-lg ${revealClass('delay-200')}`}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
            <div>
              <h3 className="font-headline text-headline-md text-light-primary">
                Academic Achievements
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Verified milestones from board, engineering, and medical entrance examinations.
              </p>
            </div>
            <div className="hidden sm:flex w-10 h-10 rounded-lg bg-light-surface border border-light-outline-variant items-center justify-center text-light-secondary shadow-sm shrink-0">
              <Award className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
            {MENTOR_ACHIEVEMENTS.map((item) => (
              <article
                key={item.id}
                className="group relative overflow-hidden flex flex-col gap-gutter-xs p-gutter-lg rounded-xl bg-light-surface border border-light-outline-variant/85 shadow-[var(--shadow-card)] transition-all duration-300 ease-out hover:-translate-y-1 hover:border-light-secondary/45 hover:shadow-[0_14px_30px_-10px_rgba(15,37,71,0.14)] h-full"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-light-primary via-light-secondary to-electric opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
                <span className="font-label text-label-sm text-light-secondary">{item.label}</span>
                <span className="font-display text-headline-lg text-light-primary tabular-nums leading-tight">
                  {item.figure}
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant pt-1">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Academic Timeline */}
        <div
          className={`p-gutter-lg lg:p-gutter-xl rounded-2xl bg-light-surface border border-light-outline-variant/85 shadow-[var(--shadow-card)] flex flex-col gap-gutter-lg ${revealClass(
            'delay-300'
          )}`}
        >
          <div>
            <h3 className="font-headline text-headline-md text-light-primary">
              Academic Journey
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Key milestones leading up to founding Seat Sprint NEET Mentorship.
            </p>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-4 gap-gutter-lg">
            {ACADEMIC_TIMELINE.map((milestone, index) => (
              <li
                key={milestone.id}
                className="relative flex flex-col gap-gutter-sm pt-gutter-md md:pt-0"
              >
                <div className="flex items-center gap-gutter-sm">
                  <span className="w-9 h-9 rounded-full bg-gradient-to-br from-light-primary to-light-secondary text-light-on-primary font-mono text-label-sm flex items-center justify-center shrink-0 tabular-nums shadow-sm">
                    {milestone.step}
                  </span>
                  {index < ACADEMIC_TIMELINE.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden md:block flex-1 h-[2px] rounded-full bg-gradient-to-r from-light-secondary/40 to-electric/25"
                    />
                  )}
                </div>
                <h4 className="font-title text-title-md text-light-primary">{milestone.title}</h4>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {milestone.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>

        {/* Student Improvement Highlight + Why I Started Seat Sprint */}
        <div
          className={`grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch ${revealClass(
            'delay-300'
          )}`}
        >
          {/* Dedicated 706 Aakash Test Series Highlight */}
          <article className="relative overflow-hidden lg:col-span-7 p-gutter-lg lg:p-gutter-xl rounded-2xl bg-gradient-to-br from-light-primary via-[#122F5B] to-[#0B3463] text-light-on-primary shadow-[var(--shadow-navy)] flex flex-col justify-between gap-gutter-lg h-full">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-electric/20 blur-3xl"
            />
            <div className="relative flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm text-electric tracking-wide">
                  {STUDENT_HIGHLIGHT.eyebrow}
                </span>
                <TrendingUp className="w-5 h-5 text-electric shrink-0" aria-hidden="true" />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline gap-gutter-sm sm:gap-gutter-md">
                <span className="font-display text-display-lg text-light-on-primary tabular-nums leading-none">
                  {STUDENT_HIGHLIGHT.score}
                </span>
                <div className="flex flex-col">
                  <span className="font-headline text-title-lg text-light-on-primary">
                    {STUDENT_HIGHLIGHT.testName}
                  </span>
                  <span className="font-body text-body-sm text-light-primary-container">
                    {STUDENT_HIGHLIGHT.heading}
                  </span>
                </div>
              </div>

              <p className="font-body text-body-md text-light-primary-container">
                {STUDENT_HIGHLIGHT.description}
              </p>
              <p className="font-body text-body-md text-light-on-primary">
                {STUDENT_HIGHLIGHT.resultDetail}
              </p>
            </div>

            <p className="relative pt-gutter-md border-t border-light-secondary/60 font-body text-body-sm text-light-primary-container">
              {STUDENT_HIGHLIGHT.disclaimer}
            </p>
          </article>

          {/* Why I Started Seat Sprint */}
          <article className="lg:col-span-5 p-gutter-lg lg:p-gutter-xl rounded-2xl bg-light-surface border border-light-outline-variant/85 shadow-[var(--shadow-card)] flex flex-col gap-gutter-md h-full">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-light-surface-container to-soft-blue border border-light-secondary/20 text-light-secondary flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-headline text-headline-md text-light-primary">
              {WHY_STARTED_SEAT_SPRINT.heading}
            </h3>
            <div className="flex flex-col gap-gutter-md">
              {WHY_STARTED_SEAT_SPRINT.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="font-body text-body-md text-light-on-surface-variant leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </article>
        </div>

        {/* Mentorship Philosophy */}
        <div className={`flex flex-col gap-gutter-lg ${revealClass('delay-300')}`}>
          <h3 className="font-headline text-headline-md text-light-primary">
            {PHILOSOPHY_SECTION.heading}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md items-stretch">
            {PHILOSOPHY_SECTION.principles.map((principle) => (
              <article
                key={principle.number}
                className="flex flex-col gap-gutter-sm p-gutter-lg rounded-xl bg-light-surface border border-light-outline-variant/85 shadow-[var(--shadow-card)] transition-all duration-300 ease-out hover:-translate-y-1 hover:border-light-secondary/45 h-full"
              >
                <span className="font-mono text-label-sm text-light-secondary tabular-nums">
                  {principle.number}
                </span>
                <h4 className="font-title text-title-md text-light-primary">{principle.title}</h4>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {principle.description}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Bottom CTA Strip */}
        <div
          className={`relative overflow-hidden p-gutter-lg lg:p-gutter-xl rounded-2xl bg-light-surface border border-light-secondary/25 shadow-[var(--shadow-card)] flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg ${revealClass(
            'delay-300'
          )}`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-light-primary via-light-secondary to-electric"
          />
          <h3 className="font-headline text-headline-md text-light-primary text-balance">
            {MENTOR_CTA.heading}
          </h3>
          <a
            href={MENTOR_CTA.href}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-gradient-to-r from-light-primary to-light-secondary text-light-on-primary font-label text-label-lg shadow-sm hover:opacity-95 transition-opacity duration-state-change shrink-0 whitespace-nowrap"
          >
            <span>{MENTOR_CTA.buttonLabel}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </div>

        {/* Quiet Accuracy & Independence Disclosure */}
        <p className="font-body text-body-sm text-light-on-surface-variant text-center max-w-3xl mx-auto">
          {MENTOR_DISCLOSURE}
        </p>
      </div>
    </section>
  );
}
