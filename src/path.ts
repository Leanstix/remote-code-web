import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const changed = () => listeners.forEach(listener => listener());
addEventListener('popstate', changed);

export function navigate(path: string, replace = false) {
  if (path === location.pathname + location.hash) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', path);
  changed();
}
export const usePath = () => useSyncExternalStore(listener => { listeners.add(listener); return () => listeners.delete(listener); }, () => location.pathname);

// Lets a real link work normally for new tabs while ordinary clicks stay in the page.
export const follow = (path: string) => ({ href: path, onClick: (event: React.MouseEvent) => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault(); navigate(path); scrollTo(0, 0);
} });
