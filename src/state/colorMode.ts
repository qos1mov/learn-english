import {useSyncExternalStore} from 'react';
import {KEYS, readRaw, writeRaw} from './storage';
import {getLearnerSession} from './session';
import {updateProgress} from './progressBridge';

/** The learner's choice: follow the phone ('system'), or always light / dark. */
export type ColorMode = 'system' | 'light' | 'dark';
export type ResolvedMode = 'light' | 'dark';

const isColorMode = (v: string | null): v is ColorMode => v === 'system' || v === 'light' || v === 'dark';

const listeners = new Set<() => void>();
let current: ColorMode | undefined;

export function getColorMode(): ColorMode {
  if (current === undefined) {
    const raw = readRaw(KEYS.colorMode);
    current = isColorMode(raw) ? raw : 'system';
  }
  return current;
}

const darkQuery = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null);

export function resolveMode(mode: ColorMode = getColorMode()): ResolvedMode {
  if (mode !== 'system') return mode;
  return darkQuery()?.matches ? 'dark' : 'light';
}

/** Puts the mode on <html> (data-mode + color-scheme) so tokens.css and native controls follow it. */
export function applyColorMode(): ResolvedMode {
  const resolved = resolveMode();
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.mode = resolved;
  }
  return resolved;
}

function emit() {
  applyColorMode();
  for (const l of listeners) l();
}

/** This device only (used when the synced choice from another phone arrives). */
export function setColorModeLocal(next: ColorMode): void {
  if (next === getColorMode() && readRaw(KEYS.colorMode) === next) return;
  current = next;
  writeRaw(KEYS.colorMode, next);
  emit();
}

/** The learner's choice: this device now, and the synced progress so their other phones follow. */
export function setColorMode(next: ColorMode): void {
  setColorModeLocal(next);
  const s = getLearnerSession();
  if (s) updateProgress(s.userId, p => (p.settings.colorMode === next ? p : {...p, settings: {...p.settings, colorMode: next}}));
}

/** True once a choice was saved on this device (not just the 'system' default). */
export const hasLocalColorMode = () => isColorMode(readRaw(KEYS.colorMode));

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEYS.colorMode) {
      current = undefined;
      emit();
    }
  };
  const q = darkQuery();
  const onSystem = () => emit();
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  q?.addEventListener?.('change', onSystem);
  return () => {
    listeners.delete(l);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
    q?.removeEventListener?.('change', onSystem);
  };
}

/** The chosen setting ('system' | 'light' | 'dark'). */
export function useColorMode(): ColorMode {
  return useSyncExternalStore(subscribe, getColorMode, getColorMode);
}

/** The mode actually shown right now. */
export function useResolvedMode(): ResolvedMode {
  return useSyncExternalStore(subscribe, () => resolveMode(), () => 'light');
}
