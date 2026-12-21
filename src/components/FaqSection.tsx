import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/mentorshipData';
import { getRevealClass, useScrollReveal } from '../hooks/useScrollReveal';

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);
  const { ref: sectionRef, visible: isVisible } = useScrollReveal<HTMLElement>();

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section ref={sectionRef} id="faq" className="bg-light-surface py-section lg:py-section-lg">
      <div className="max-w-4xl mx-auto px-gutter-md lg:px-gutter-xl">
        <div className={`text-center mb-section-sm ${getRevealClass(isVisible)}`}>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary mb-gutter-sm">
            Frequently asked questions
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant">
            Clear answers about how Seat Sprint mentorship sessions and plans work.
          </p>
        </div>

        <div className={`flex flex-col gap-gutter-md ${getRevealClass(isVisible, 'delay-100')}`}>
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-lg border border-light-outline-variant p-gutter-lg transition-colors duration-200 ${
                  isOpen
                    ? 'bg-light-surface-container-low border-light-secondary/40'
                    : 'bg-light-surface hover:border-light-outline'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  onClick={() => toggleItem(item.id)}
                  className="w-full flex items-center justify-between gap-gutter-md text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric rounded-sm"
                >
                  <span className="font-body text-title-md text-light-primary">{item.question}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-light-secondary shrink-0 transition-transform duration-300 ease-out motion-reduce:transition-none ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id={`faq-panel-${item.id}`}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="pt-gutter-md font-body text-body-md text-light-on-surface-variant">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
