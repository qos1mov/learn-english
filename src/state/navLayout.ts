import {useSyncExternalStore} from 'react';
import {KEYS, readRaw, writeRaw} from './storage';
import {getLearnerSession} from './session';
import {updateProgress} from './progressBridge';

export type NavLayout = 'auto' | 'left' | 'bottom';

const isNavLayout = (v: string | null): v is NavLayout => v === 'auto' || v === 'left' || v === 'bottom';

const listeners = new Set<() => void>();
let current: NavLayout | undefined;

export function getNavLayout(): NavLayout {
  if (current === undefined) {
    const raw = readRaw(KEYS.navLayout);
    current = isNavLayout(raw) ? raw : 'auto';
  }
  return current;
}

/** This device only (used when the synced choice from another phone arrives). */
export function setNavLayoutLocal(next: NavLayout): void {
  if (next === getNavLayout() && readRaw(KEYS.navLayout) === next) return;
  current = next;
  writeRaw(KEYS.navLayout, next);
  for (const l of listeners) l();
}

/** The learner's choice: this device now, and the synced progress so their other phones follow. */
export function setNavLayout(next: NavLayout): void {
  setNavLayoutLocal(next);
  const s = getLearnerSession();
  if (s) updateProgress(s.userId, p => (p.settings.navLayout === next ? p : {...p, settings: {...p.settings, navLayout: next}}));
}

/** True once a choice was saved on this device (not just the 'auto' default). */
export const hasLocalNavLayout = () => isNavLayout(readRaw(KEYS.navLayout));

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEYS.navLayout) {
      current = undefined;
      l();
    }
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

export function useNavLayout(): NavLayout {
  return useSyncExternalStore(subscribe, getNavLayout, getNavLayout);
}
