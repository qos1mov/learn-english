import type {LevelContent, LevelId} from './levelSchema';

/** One published content release, as the app holds it in memory. */
export interface ContentRelease {
  version: number;
  track: unknown;
  banks: Record<string, unknown[]>;
  levels: Record<LevelId, LevelContent>;
}

let current: ContentRelease | null = null;

export function setContent(release: ContentRelease): void {
  current = release;
}

export function content(): ContentRelease {
  if (!current) throw new Error('content not loaded: call loadRelease() before importing screens');
  return current;
}

export function bank<T>(name: string): T[] {
  return (content().banks[name] ?? []) as T[];
}

/** A named value from the 'constants' bank, stored there as {id, value}. */
export function constant<T>(id: string): T {
  const row = bank<{id: string; value: unknown}>('constants').find(c => c.id === id);
  if (!row) throw new Error(`content constant missing: ${id}`);
  return row.value as T;
}

export function level(id: LevelId): LevelContent {
  return content().levels[id];
}
