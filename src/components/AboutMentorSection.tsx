import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  GraduationCap,
  ImagePlus,
  Trash2,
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

const MENTOR_PHOTO_STORAGE_KEY = 'seat_sprint_mentor_photo_v1';

export function AboutMentorSection() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(MENTOR_PHOTO_STORAGE_KEY) || MENTOR_PROFILE.defaultPhotoUrl;
    } catch {
      return MENTOR_PROFILE.defaultPhotoUrl;
    }
  });
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (photoUrl) {
        localStorage.setItem(MENTOR_PHOTO_STORAGE_KEY, photoUrl);
      } else {
        localStorage.removeItem(MENTOR_PHOTO_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota limits for large images
    }
  }, [photoUrl]);

  const handlePhotoSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Please choose an image smaller than 4 MB.');
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setUploadError('Could not read that image file. Please try another photo.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <section
      id="about-mentor"
      className="bg-light-surface-container-low py-section lg:py-section-lg border-b border-light-outline-variant"
    >
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl flex flex-col gap-section-sm">
        {/* Section Header */}
        <div className="max-w-3xl flex flex-col gap-gutter-sm">
          <div className="inline-flex items-center gap-gutter-sm self-start text-light-secondary">
            <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
            <span className="font-label text-label-sm tracking-wide">
              {MENTOR_PROFILE.sectionLabel}
            </span>
          </div>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary text-balance">
            {MENTOR_PROFILE.headline}
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
            {MENTOR_PROFILE.supportingHeadline}
          </p>
        </div>

        {/* Profile Split: Uploadable Photo Frame + Personal Introduction */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Mentor Portrait Card */}
          <div className="lg:col-span-4 flex flex-col gap-gutter-md">
            <div className="relative">
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -bottom-2.5 -right-2.5 inset-0 rounded-xl bg-light-surface-container border border-light-outline-variant/60"
              />
              <div className="relative overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface shadow-[var(--shadow-card)] aspect-[3/4] flex flex-col">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={`${MENTOR_PROFILE.name}, ${MENTOR_PROFILE.position}`}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center gap-gutter-md p-gutter-xl text-center bg-gradient-to-b from-light-surface via-light-surface-container-low to-light-surface-container">
                    <div className="w-16 h-16 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shadow-sm">
                      <GraduationCap className="w-8 h-8" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="font-headline text-title-lg text-light-primary">
                        {MENTOR_PROFILE.name}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Profile photograph placeholder
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-secondary transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Upload Your Photo</span>
                    </button>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="sr-only"
                  aria-label="Upload mentor profile photograph"
                />
              </div>
            </div>

            {uploadError && (
              <p className="font-body text-body-sm text-light-error" role="alert">
                {uploadError}
              </p>
            )}

            {/* Caption + Photo Actions */}
            <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
              <div className="flex items-start justify-between gap-gutter-sm">
                <div>
                  <h3 className="font-headline text-title-lg text-light-primary">
                    {MENTOR_PROFILE.name}
                  </h3>
                  <p className="font-label text-label-sm text-light-secondary">
                    {MENTOR_PROFILE.position}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {MENTOR_PROFILE.college}
                  </p>
                </div>
                {photoUrl && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-gutter-sm py-1 rounded-sm border border-light-outline-variant bg-light-surface text-light-primary font-label text-label-sm hover:bg-light-surface-container-low transition-colors cursor-pointer"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      aria-label="Remove uploaded photo"
                      onClick={() => setPhotoUrl(null)}
                      className="p-1.5 rounded-sm border border-light-outline-variant bg-light-surface text-light-outline hover:text-light-error transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Personal Introduction */}
          <div className="lg:col-span-8 p-gutter-lg lg:p-gutter-xl rounded-xl bg-light-surface border border-light-outline-variant shadow-[var(--shadow-card)] flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
              <BookOpen className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
              <h3 className="font-headline text-title-lg text-light-primary">
                Personal Introduction
              </h3>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {MENTOR_PROFILE.introductionParagraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="font-body text-body-md text-light-on-surface-variant leading-relaxed text-pretty"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </div>

        {/* Academic Achievements Grid */}
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
            <div>
              <h3 className="font-headline text-headline-md text-light-primary">
                Academic Achievements
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Verified milestones from board, engineering, and medical entrance examinations.
              </p>
            </div>
            <Award className="w-6 h-6 text-light-secondary shrink-0 hidden sm:block" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
            {MENTOR_ACHIEVEMENTS.map((item) => (
              <article
                key={item.id}
                className="flex flex-col gap-gutter-xs p-gutter-lg rounded-lg bg-light-surface border border-light-outline-variant shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-0.5 h-full"
              >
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
        <div className="p-gutter-lg lg:p-gutter-xl rounded-xl bg-light-surface border border-light-outline-variant shadow-[var(--shadow-card)] flex flex-col gap-gutter-lg">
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
                  <span className="w-8 h-8 rounded-full bg-light-surface-container border border-light-outline-variant text-light-primary font-mono text-label-sm flex items-center justify-center shrink-0 tabular-nums">
                    {milestone.step}
                  </span>
                  {index < ACADEMIC_TIMELINE.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden md:block flex-1 h-px bg-light-outline-variant"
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* Dedicated 706 Aakash Test Series Highlight */}
          <article className="lg:col-span-7 p-gutter-lg lg:p-gutter-xl rounded-xl bg-light-primary text-light-on-primary shadow-[var(--shadow-navy)] flex flex-col justify-between gap-gutter-lg h-full">
            <div className="flex flex-col gap-gutter-md">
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

            <p className="pt-gutter-md border-t border-light-secondary font-body text-body-sm text-light-primary-container">
              {STUDENT_HIGHLIGHT.disclaimer}
            </p>
          </article>

          {/* Why I Started Seat Sprint */}
          <article className="lg:col-span-5 p-gutter-lg lg:p-gutter-xl rounded-xl bg-light-surface border border-light-outline-variant shadow-[var(--shadow-card)] flex flex-col gap-gutter-md h-full">
            <div className="w-10 h-10 rounded-md bg-light-surface-container text-light-secondary flex items-center justify-center shrink-0">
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
        <div className="flex flex-col gap-gutter-lg">
          <h3 className="font-headline text-headline-md text-light-primary">
            {PHILOSOPHY_SECTION.heading}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md items-stretch">
            {PHILOSOPHY_SECTION.principles.map((principle) => (
              <article
                key={principle.number}
                className="flex flex-col gap-gutter-sm p-gutter-lg rounded-lg bg-light-surface border border-light-outline-variant transition-transform duration-200 hover:-translate-y-0.5 h-full"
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
        <div className="p-gutter-lg lg:p-gutter-xl rounded-xl bg-light-surface border border-light-outline-variant shadow-[var(--shadow-card)] flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
          <h3 className="font-headline text-headline-md text-light-primary text-balance">
            {MENTOR_CTA.heading}
          </h3>
          <a
            href={MENTOR_CTA.href}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors duration-state-change shrink-0 whitespace-nowrap"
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
