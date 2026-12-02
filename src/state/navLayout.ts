import {useSyncExternalStore} from 'react';
import {KEYS, readRaw, writeRaw} from './storage';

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

export function setNavLayout(next: NavLayout): void {
  current = next;
  writeRaw(KEYS.navLayout, next);
  for (const l of listeners) l();
}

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
