import {allLessons, readyUnits, unitOfLesson} from '../content/index';
import {LEVEL_IDS, type LevelId} from '../content/levelSchema';
import type {Track} from '../content/types';
import {diffDays, type DayKey} from './dates';
import {dueItems} from './srs';
import {ieltsUnlocked} from './ieltsGate';
import type {LearnerProgress} from '../state/model';
import {readJSON, writeJSON} from '../state/storage';

export type GuidedStepKind = 'review' | 'grammar' | 'listening' | 'reading' | 'production';

export const GUIDED_STEP_ORDER: readonly GuidedStepKind[] = [
  'review',
  'grammar',
  'listening',
  'reading',
  'production',
];

/**
 * Hard cap on daily due reviews so missed days never pile up as overwhelming debt.
 */
export const DAILY_REVIEW_CAP = 15;

export interface GuidedStep {
  kind: GuidedStepKind;
  order: 1 | 2 | 3 | 4 | 5;
  titleUz: string;
  subtitleUz: string;
  minutes: number;
  route: string;
  meta: {
    dueCount?: number;
    rawDueCount?: number;
    lessonId?: string;
    allLessonsDone?: boolean;
    level?: LevelId;
    productionKind?: 'writing' | 'speaking';
  };
}

export interface GuidedDayPlan {
  day: DayKey;
  learnerId: string;
  level: LevelId;
  steps: GuidedStep[];
  totalMinutes: number;
}

export interface GuidedDayState {
  version: 1;
  learnerId: string;
  day: DayKey;
  done: Record<GuidedStepKind, boolean>;
  updatedAt: string;
}

export function guidedDayStorageKey(learnerId: string, day: DayKey): string {
  return `le:v1:guided:${learnerId}:${day}`;
}

function emptyDoneMap(): Record<GuidedStepKind, boolean> {
  return {
    review: false,
    grammar: false,
    listening: false,
    reading: false,
    production: false,
  };
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isGuidedDayState(v: unknown): v is GuidedDayState {
  if (!isObj(v) || v.version !== 1) return false;
  if (typeof v.learnerId !== 'string' || typeof v.day !== 'string') return false;
  if (!isObj(v.done)) return false;
  for (const k of GUIDED_STEP_ORDER) {
    if (typeof v.done[k] !== 'boolean') return false;
  }
  return typeof v.updatedAt === 'string';
}

export function emptyGuidedDayState(learnerId: string, day: DayKey): GuidedDayState {
  return {
    version: 1,
    learnerId,
    day,
    done: emptyDoneMap(),
    updatedAt: '',
  };
}

/** Loads persisted Guided Day completion for `learnerId` on `day`. */
export function loadGuidedDay(learnerId: string, day: DayKey): GuidedDayState {
  const fallback = emptyGuidedDayState(learnerId, day);
  const loaded = readJSON(guidedDayStorageKey(learnerId, day), fallback, isGuidedDayState);
  if (loaded.learnerId !== learnerId || loaded.day !== day) return fallback;
  return loaded;
}

/** Marks a Guided Day step done (or undone) and persists to localStorage. */
export function markGuidedStepDone(
  learnerId: string,
  day: DayKey,
  step: GuidedStepKind,
  done = true,
  now: string = new Date().toISOString(),
): GuidedDayState {
  const current = loadGuidedDay(learnerId, day);
  const next: GuidedDayState = {
    version: 1,
    learnerId,
    day,
    done: {...current.done, [step]: done},
    updatedAt: now,
  };
  writeJSON(guidedDayStorageKey(learnerId, day), next);
  return next;
}

function normalizeLevel(raw?: string): LevelId {
  // Unit levels are stored as e.g. 'A1 · IELTS 3.5': read the leading CEFR code.
  const m = (raw ?? '').trim().toLowerCase().match(/^(a1|a2|b1|b2|c1|c2)\b/);
  const code = m ? m[1] : 'a1';
  return (LEVEL_IDS as readonly string[]).includes(code) ? (code as LevelId) : 'a1';
}

/** Infers the learner's current CEFR level from their next uncompleted lesson's unit. */
export function inferLearnerLevel(progress: LearnerProgress, track: Track): LevelId {
  const lessons = allLessons(track);
  const next = lessons.find(l => !progress.completed[l.id]) ?? lessons[lessons.length - 1];
  if (next) {
    const unit = unitOfLesson(track, next.id);
    if (unit?.level) return normalizeLevel(unit.level);
  }
  const firstUnit = readyUnits(track)[0];
  return normalizeLevel(firstUnit?.level);
}

/**
 * Builds an ordered 5-step Guided Day plan:
 * 1. Review (capped spaced repetition so missed days never pile up as debt)
 * 2. Grammar (next uncompleted lesson in track)
 * 3. Listening (level-appropriate listening practice)
 * 4. Reading (level-appropriate reading practice)
 * 5. Production (alternating writing / speaking practice)
 */
export function buildGuidedDayPlan(progress: LearnerProgress, track: Track, today: DayKey): GuidedDayPlan {
  const reviewCap = Math.min(DAILY_REVIEW_CAP, track.reviewSessionCap > 0 ? track.reviewSessionCap : DAILY_REVIEW_CAP);
  const rawDue = dueItems(Object.values(progress.items), today).length;
  const cappedDue = Math.min(rawDue, reviewCap);

  const lessons = allLessons(track);
  const nextUncompleted = lessons.find(l => !progress.completed[l.id]);
  const grammarLesson = nextUncompleted ?? lessons[lessons.length - 1];
  const allLessonsDone = !nextUncompleted;

  const level = inferLearnerLevel(progress, track);
  const levelLabel = level.toUpperCase();
  // Below B2 the IELTS screens are locked: send skill steps to the level exercises instead.
  const ielts = ieltsUnlocked(level);

  // Alternate production between writing and speaking by calendar day parity.
  const dayParity = Math.abs(diffDays('2026-01-01', today)) % 2;
  const productionKind: 'writing' | 'speaking' = dayParity === 0 ? 'writing' : 'speaking';

  const reviewSubtitle =
    rawDue === 0
      ? "Bugun muddati kelgan so'zlar yo'q — qisqa mustahkamlash"
      : rawDue > cappedDue
        ? `${cappedDue} ta so'z takrorlanadi (jami ${rawDue} tadan kunlik limit — qarz yig'ilmaydi)`
        : `${cappedDue} ta so'zni xotirada mustahkamlash`;

  const steps: GuidedStep[] = [
    {
      kind: 'review',
      order: 1,
      titleUz: "So'zlarni takrorlash",
      subtitleUz: reviewSubtitle,
      minutes: cappedDue > 0 ? Math.max(3, Math.ceil(cappedDue / 3)) : 2,
      route: '/review',
      meta: {
        dueCount: cappedDue,
        rawDueCount: rawDue,
      },
    },
    {
      kind: 'grammar',
      order: 2,
      titleUz: allLessonsDone ? `Takroriy dars: ${grammarLesson?.title ?? 'Grammatika'}` : `Yangi dars: ${grammarLesson?.title ?? 'Grammatika'}`,
      subtitleUz: allLessonsDone
        ? 'Barcha darslar tugatilgan — eng oxirgi darsni mustahkamlang'
        : `${levelLabel} bosqichi · navbatdagi asosiy grammatika darsi`,
      minutes: grammarLesson?.minutes ?? 5,
      route: grammarLesson ? `/lesson/${grammarLesson.id}` : '/tenses',
      meta: {
        lessonId: grammarLesson?.id,
        allLessonsDone,
        level,
      },
    },
    {
      kind: 'listening',
      order: 3,
      titleUz: `Tinglab tushunish (${levelLabel})`,
      subtitleUz: `${levelLabel} darajasiga mos audio matn va savollar`,
      minutes: 6,
      route: ielts ? '/listening' : '/exam',
      meta: {level},
    },
    {
      kind: 'reading',
      order: 4,
      titleUz: `O'qib tushunish (${levelLabel})`,
      subtitleUz: `${levelLabel} darajasiga mos matn va dalil topish mashqi`,
      minutes: 7,
      route: ielts ? '/reading' : '/exam',
      meta: {level},
    },
    {
      kind: 'production',
      order: 5,
      titleUz: productionKind === 'writing' ? `Yozish amaliyoti (${levelLabel})` : `Gapirish amaliyoti (${levelLabel})`,
      subtitleUz:
        productionKind === 'writing'
          ? 'Bugungi faol ishlab chiqarish: qisqa insho yoki xat yozish'
          : 'Bugungi faol ishlab chiqarish: ovoz chiqarib javob berish',
      minutes: 8,
      route: productionKind === 'writing' ? '/writing' : ielts ? '/speaking' : '/exam',
      meta: {level, productionKind},
    },
  ];

  const totalMinutes = steps.reduce((sum, s) => sum + s.minutes, 0);
  return {
    day: today,
    learnerId: progress.learnerId,
    level,
    steps,
    totalMinutes,
  };
}

export function guidedDayProgress(
  plan: GuidedDayPlan,
  state: GuidedDayState,
): {completed: number; total: number; percent: number; nextStep: GuidedStep | null} {
  const total = plan.steps.length;
  const completed = plan.steps.filter(s => state.done[s.kind]).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const nextStep = plan.steps.find(s => !state.done[s.kind]) ?? null;
  return {completed, total, percent, nextStep};
}
