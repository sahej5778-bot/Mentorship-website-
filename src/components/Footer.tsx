import { Briefcase, Camera, PlaySquare, Zap } from 'lucide-react';
import { LegalDocKey, SocialChannel } from '../types/seatSprint';

interface FooterProps {
  onOpenLegalDoc: (doc: LegalDocKey) => void;
  onSocialClick: (channel: SocialChannel) => void;
  onOpenAdmin: () => void;
}

export function Footer({ onOpenLegalDoc, onSocialClick, onOpenAdmin }: FooterProps) {
  return (
    <footer className="bg-light-surface-container-low border-t border-light-outline-variant py-section-sm">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pb-gutter-xl border-b border-light-outline-variant">
          <div className="md:col-span-5 flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center">
                <Zap className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-title-md text-light-primary leading-tight">
                  Seat Sprint
                </span>
                <span className="font-label text-label-sm text-light-secondary">
                  NEET Mentorship
                </span>
              </div>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant max-w-sm">
              Personalized academic strategy, 1:1 mentor consultations, and structured
              accountability for NEET aspirants.
            </p>
            <div className="flex items-center gap-gutter-md pt-gutter-xs">
              <button
                type="button"
                aria-label="Seat Sprint on YouTube"
                onClick={() => onSocialClick('youtube')}
                className="w-9 h-9 rounded-md bg-light-surface border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:text-light-primary hover:border-light-primary transition-colors cursor-pointer"
              >
                <PlaySquare className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Seat Sprint on Instagram"
                onClick={() => onSocialClick('instagram')}
                className="w-9 h-9 rounded-md bg-light-surface border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:text-light-primary hover:border-light-primary transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Seat Sprint on LinkedIn"
                onClick={() => onSocialClick('linkedin')}
                className="w-9 h-9 rounded-md bg-light-surface border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:text-light-primary hover:border-light-primary transition-colors cursor-pointer"
              >
                <Briefcase className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="md:col-span-3 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-lg text-light-primary mb-gutter-xs">Platform</h3>
            <a
              href="#about-mentor"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
            >
              About
            </a>
            <a
              href="#services"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
            >
              Services
            </a>
            <a
              href="#faq"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
            >
              FAQ
            </a>
            <button
              type="button"
              onClick={() => onOpenLegalDoc('contact')}
              className="text-left font-body text-body-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
            >
              Contact
            </button>
          </div>

          <div className="md:col-span-4 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-lg text-light-primary mb-gutter-xs">Legal</h3>
            <button
              type="button"
              onClick={() => onOpenLegalDoc('privacy')}
              className="text-left font-body text-body-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalDoc('terms')}
              className="text-left font-body text-body-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
            >
              Terms &amp; Conditions
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalDoc('refund')}
              className="text-left font-body text-body-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
            >
              Refund Policy
            </button>
          </div>
        </div>

        <div className="pt-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            © 2026 Seat Sprint NEET Mentorship. All rights reserved.
          </p>
          <div className="flex items-center gap-gutter-md">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Designed for clarity, strategy, and accountability.
            </p>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="font-label text-label-sm text-light-outline hover:text-light-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              Manage Slots
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
