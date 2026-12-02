/** Lightweight module-level signal so audio playback counts toward the 90s activity window. */
let activeAudioCount = 0;
let lastAudioMs = 0;

export function notifyAudioStart(): void {
  activeAudioCount += 1;
  lastAudioMs = Date.now();
}

export function notifyAudioEnd(): void {
  activeAudioCount = Math.max(0, activeAudioCount - 1);
  lastAudioMs = Date.now();
}

export function notifyAudioReset(): void {
  activeAudioCount = 0;
  lastAudioMs = Date.now();
}

export function getAudioActivity(): {playing: boolean; lastAudioMs: number} {
  return {playing: activeAudioCount > 0, lastAudioMs};
}
