import { useEffect } from 'react';
import { X } from 'lucide-react';
import { INFO_DOCS } from '../data/mentorshipData';
import { LegalDocKey } from '../types/seatSprint';

interface InfoModalProps {
  activeDoc: LegalDocKey | null;
  onClose: () => void;
}

export function InfoModal({ activeDoc, onClose }: InfoModalProps) {
  useEffect(() => {
    if (!activeDoc) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [activeDoc, onClose]);

  if (!activeDoc) return null;

  const doc = INFO_DOCS[activeDoc];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-primary/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-xl bg-light-surface border border-light-outline-variant shadow-[var(--shadow-flagship)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md bg-light-surface border-b border-light-outline-variant">
          <div>
            <h2 id="info-modal-title" className="font-headline text-headline-md text-light-primary">
              {doc.title}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {doc.updatedLabel}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="w-9 h-9 rounded-md border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-gutter-lg flex flex-col gap-gutter-lg">
          {doc.sections.map((section) => (
            <div key={section.heading} className="flex flex-col gap-gutter-xs">
              <h3 className="font-title text-title-md text-light-primary">{section.heading}</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">{section.body}</p>
            </div>
          ))}
        </div>
        <div className="px-gutter-lg py-gutter-md border-t border-light-outline-variant bg-light-surface-container-low flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-secondary transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
