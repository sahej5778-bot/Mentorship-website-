import { useEffect, useRef, useState } from 'react';

interface UseScrollRevealOptions {
  /** Fraction of element visible before revealing (default 0.1) */
  threshold?: number;
  /** IntersectionObserver rootMargin */
  rootMargin?: string;
}

/**
 * Lightweight, one-shot IntersectionObserver hook for GPU-friendly scroll reveals.
 * Triggers once per section so animations never replay when scrolling up and down,
 * and respects prefers-reduced-motion.
 */
export function useScrollReveal<T extends HTMLElement = HTMLElement>({
  threshold = 0.1,
  rootMargin = '0px 0px -36px 0px',
}: UseScrollRevealOptions = {}) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  return { ref, visible };
}

/**
 * Returns Tailwind classes for a smooth fade-in + slight slide-up reveal.
 */
export function getRevealClass(visible: boolean, delayClass = ''): string {
  return `transition-all duration-700 ease-out motion-reduce:transition-none motion-reduce:translate-y-0 motion-reduce:opacity-100 ${delayClass} ${
    visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
  }`;
}
