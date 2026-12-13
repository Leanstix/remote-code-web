import { useEffect, useRef, useState, type RefObject } from 'react';

const query = () => matchMedia('(prefers-reduced-motion: reduce)');
export function useCalm() {
  const [calm, setCalm] = useState(() => query().matches);
  useEffect(() => { const media = query(), change = () => setCalm(media.matches); media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
  return calm;
}

// True once the element has come into view, and at once where that cannot be observed.
export function useSeen<T extends Element>(margin = '-20%'): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (seen || !ref.current) return;
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) setSeen(true); }, { rootMargin: `0px 0px ${margin} 0px` });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [seen, margin]);
  return [ref, seen];
}

// Calls back with how far the page has scrolled through a tall element, from 0 to 1.
export function useProgress(ref: RefObject<HTMLElement | null>, onMove: (progress: number) => void, on = true) {
  const move = useRef(onMove); move.current = onMove;
  useEffect(() => {
    if (!on) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const element = ref.current; if (!element) return;
      const { top, height } = element.getBoundingClientRect();
      move.current(Math.min(1, Math.max(0, -top / Math.max(1, height - innerHeight))));
    };
    const ask = () => { frame ||= requestAnimationFrame(measure); };
    measure(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', ask); };
  }, [ref, on]);
}
