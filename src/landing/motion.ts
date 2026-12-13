import { useEffect, useRef, useState, type RefObject } from 'react';

const query = () => matchMedia('(prefers-reduced-motion: reduce)');
export function useCalm() {
  const [calm, setCalm] = useState(() => query().matches);
  useEffect(() => { const media = query(), change = () => setCalm(media.matches); media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
  return calm;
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
