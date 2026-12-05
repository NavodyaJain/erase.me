import { useSyncExternalStore } from 'react';

/** True from 1024px, where the desktop boards apply. Where one screen is worded differently on the two, this chooses. */
const WIDE = '(min-width: 1024px)';
const subscribe = (change: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener?.('change', change);
  return () => query.removeEventListener?.('change', change);
};
export const useWide = () => useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);
