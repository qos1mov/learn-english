import {useEffect, useRef} from 'react';
import {isActiveTick} from './activity';
import {getAudioActivity} from './audioActivity';
import type {DayKey} from './dates';
import {useProgress} from '../state/ProgressContext';

const TICK_SEC = 5;

/**
 * Tracks active learning time for the signed-in learner:
 * - Active time increments ONLY when tab is visible AND focused AND there was
 *   user input or audio playback in the last 90 seconds.
 * - Tracks open time, active time, and times the learner left the tab/window.
 * - Nothing outside this app is tracked.
 */
export function useActivityTracker(learnerId: string, today: DayKey, enabled: boolean): void {
  const {recordActivityTick} = useProgress();
  const lastInputMs = useRef<number>(Date.now());
  const wasEngaged = useRef<boolean>(true);
  const pendingOpen = useRef<number>(0);
  const pendingActive = useRef<number>(0);
  const pendingLeft = useRef<number>(0);

  useEffect(() => {
    if (!enabled || typeof document === 'undefined' || typeof window === 'undefined') return;

    const markInput = () => {
      lastInputMs.current = Date.now();
    };

    const isEngagedNow = () => document.visibilityState === 'visible' && document.hasFocus();
    wasEngaged.current = isEngagedNow();

    const checkLeave = () => {
      const nowEngaged = isEngagedNow();
      if (wasEngaged.current && !nowEngaged) {
        pendingLeft.current += 1;
      }
      wasEngaged.current = nowEngaged;
    };

    const flush = () => {
      if (pendingOpen.current > 0 || pendingActive.current > 0 || pendingLeft.current > 0) {
        const openDelta = pendingOpen.current;
        const activeDelta = pendingActive.current;
        const leftDelta = pendingLeft.current;
        pendingOpen.current = 0;
        pendingActive.current = 0;
        pendingLeft.current = 0;
        recordActivityTick(learnerId, today, {openDelta, activeDelta, leftDelta});
      }
    };

    const timer = window.setInterval(() => {
      const visible = document.visibilityState === 'visible';
      const focused = document.hasFocus();
      const audio = getAudioActivity();
      if (visible) pendingOpen.current += TICK_SEC;
      if (
        isActiveTick({
          visible,
          focused,
          nowMs: Date.now(),
          lastInputMs: lastInputMs.current,
          lastAudioMs: audio.lastAudioMs,
          audioPlaying: audio.playing,
        })
      ) {
        pendingActive.current += TICK_SEC;
      }
      flush();
    }, TICK_SEC * 1000);

    const inputEvents = ['pointerdown', 'keydown', 'input', 'scroll'] as const;
    for (const ev of inputEvents) window.addEventListener(ev, markInput, {passive: true});
    document.addEventListener('visibilitychange', checkLeave);
    window.addEventListener('focus', checkLeave);
    window.addEventListener('blur', checkLeave);
    window.addEventListener('pagehide', flush);

    return () => {
      window.clearInterval(timer);
      for (const ev of inputEvents) window.removeEventListener(ev, markInput);
      document.removeEventListener('visibilitychange', checkLeave);
      window.removeEventListener('focus', checkLeave);
      window.removeEventListener('blur', checkLeave);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [learnerId, today, enabled, recordActivityTick]);
}
