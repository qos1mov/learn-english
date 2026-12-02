import {
  WRITING_STAGES,
  countWords,
  type WritingStage,
  type WritingState,
} from './writing';

export interface StageMeta {
  stage: WritingStage;
  label: string;
  labelUz: string;
  descriptionUz: string;
  hasTimer: boolean;
  /** Minimum AI overall band to pass when evaluated by AI (B2–C2). */
  aiPassBand?: number;
}

export const STAGE_META: Record<WritingStage, StageMeta> = {
  A1: {
    stage: 'A1',
    label: 'A1 · Boshlang‘ich',
    labelUz: 'So‘z tartibi, namuna ko‘chirish, bo‘sh joy to‘ldirish, bitta gap yozish',
    descriptionUz: 'Har darsda faqat bitta aniq gap yozamiz. Taymer ham, uzun matn ham yo‘q.',
    hasTimer: false,
  },
  A2: {
    stage: 'A2',
    label: 'A2 · Kundalik',
    labelUz: '3–5 ta bog‘langan gap, kundalik tartib, o‘tgan zamon, qisqa xabarlar',
    descriptionUz: 'Endi 3–5 ta gapni bog‘lab yozishni mashq qilamiz.',
    hasTimer: false,
  },
  B1: {
    stage: 'B1',
    label: 'B1 · O‘rta',
    labelUz: 'Paragraflar, bog‘lovchi so‘zlar, xatlar, sababli fikr bildirish',
    descriptionUz: 'Fikringizni sabab va misollar bilan paragrafda ifodalang.',
    hasTimer: false,
  },
  B2: {
    stage: 'B2',
    label: 'B2 · IELTS Asoslari',
    labelUz: 'IELTS Task 1 (jadval, jarayon, xarita) va Task 2 insho tuzilmasi',
    descriptionUz: 'IELTS Academic Task 1 va Task 2 asosiy tuzilmasi. Taymer bilan mashq.',
    hasTimer: true,
    aiPassBand: 5.5,
  },
  C1: {
    stage: 'C1',
    label: 'C1 · Akademik',
    labelUz: 'Dalillash, izchillik, parafraza va akademik lug‘at',
    descriptionUz: 'Kuchli dalillar, aniq akademik so‘zlar va ravon bog‘lanish.',
    hasTimer: true,
    aiPassBand: 6.5,
  },
  C2: {
    stage: 'C2',
    label: 'C2 · Band 9 Mock',
    labelUz: 'Aniqlik, yumshoq ifoda (hedging), uslub va to‘liq vaqtli sinovlar',
    descriptionUz: 'To‘liq vaqtli IELTS sinovlari va Band 9 darajasidagi uslub.',
    hasTimer: true,
    aiPassBand: 7.0,
  },
};

export interface TaskSpecForCheck {
  id: string;
  stage: WritingStage;
  minWords: number;
  maxWords?: number;
  minSentences: number;
  maxSentences?: number;
  /** Groups of acceptable words/phrases: at least one word from each group should appear. */
  requiredAnyOf?: string[][];
}

export interface OfflineIssue {
  code: string;
  severity: 'error' | 'hint';
  labelUz: string;
  detailUz: string;
  example?: string;
}

export interface OfflineCheckResult {
  passed: boolean;
  words: number;
  sentences: number;
  issues: OfflineIssue[];
  /** Clear statement of what offline checking cannot verify. */
  cannotCheckUz: string;
}

export const OFFLINE_CANNOT_CHECK_UZ =
  'Oflayn tekshiruv ma’no, mantiqiy izchillik, tabiiy uslub va murakkab grammatikani tekshira olmaydi. To‘liq tahlil uchun AI baholashdan foydalaning.';

/** Splits text into non-empty sentences. */
export function splitSentences(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  return trimmed
    .split(/(?<=[.!?])\s+|\n+/)
    .map(s => s.trim())
    .filter(s => s.length > 0 && /[\p{L}\p{N}]/u.test(s));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsPhrase(lowerText: string, phrase: string): boolean {
  const p = phrase.toLowerCase().trim();
  if (!p) return false;
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(p)}([^\\p{L}\\p{N}]|$)`, 'iu');
  return re.test(lowerText);
}

/**
 * Pure offline writing checker.
 * Checks capitalization, punctuation, length, sentence count, required/alternative words,
 * and gentle structure hints. Never blindly marks valid alternatives wrong.
 */
export function checkWritingOffline(task: TaskSpecForCheck, text: string): OfflineCheckResult {
  const trimmed = text.trim();
  const words = countWords(trimmed);
  const sentences = splitSentences(trimmed);
  const issues: OfflineIssue[] = [];

  if (!trimmed) {
    return {
      passed: false,
      words: 0,
      sentences: 0,
      issues: [
        {
          code: 'empty',
          severity: 'error',
          labelUz: 'Matn bo‘sh',
          detailUz: 'Avval javobingizni yozing.',
        },
      ],
      cannotCheckUz: OFFLINE_CANNOT_CHECK_UZ,
    };
  }

  // 1. Word count
  if (words < task.minWords) {
    issues.push({
      code: 'word_count_short',
      severity: 'error',
      labelUz: 'So‘z soni kam',
      detailUz: `Kamida ${task.minWords} ta so‘z yozing (hozir ${words} ta).`,
    });
  } else if (task.maxWords !== undefined && words > task.maxWords) {
    issues.push({
      code: 'word_count_long',
      severity: 'hint',
      labelUz: 'So‘z soni ko‘p',
      detailUz: `Bu bosqichda ${task.maxWords} ta so‘zgacha yozish tavsiya etiladi (hozir ${words} ta).`,
    });
  }

  // 2. Sentence count
  if (sentences.length < task.minSentences) {
    issues.push({
      code: 'sentence_count_short',
      severity: 'error',
      labelUz: 'Gaplar soni yetarli emas',
      detailUz: `Kamida ${task.minSentences} ta alohida gap yozing (hozir ${sentences.length} ta). Nuqta (.) bilan ajrating.`,
    });
  } else if (task.maxSentences !== undefined && sentences.length > task.maxSentences) {
    issues.push({
      code: 'sentence_count_long',
      severity: 'hint',
      labelUz: 'Gaplar soni ko‘p',
      detailUz: `Bu mashqda ${task.maxSentences} ta gapgacha yozing (hozir ${sentences.length} ta).`,
    });
  }

  // 3. Capitalization at start of sentences & standalone "i"
  const uncapitalized = sentences.find(s => /^\p{Ll}/u.test(s));
  if (uncapitalized) {
    issues.push({
      code: 'capitalization',
      severity: 'error',
      labelUz: 'Bosh harf yo‘q',
      detailUz: 'Har bir gap bosh harf bilan boshlanishi kerak.',
      example: uncapitalized.slice(0, 50),
    });
  }

  const lowercaseI = trimmed.match(/(?:^|\s)i(?:\s|[.,!?']|$)/);
  if (lowercaseI) {
    issues.push({
      code: 'pronoun_i',
      severity: 'error',
      labelUz: '"I" olmoshini katta harfda yozing',
      detailUz: 'Ingliz tilida "I" (men) har doim katta harf bilan yoziladi.',
    });
  }

  // 4. Ending punctuation
  if (!/[.!?]["')\]]*$/.test(trimmed)) {
    issues.push({
      code: 'punctuation_end',
      severity: 'error',
      labelUz: 'Oxirida tinish belgisi yo‘q',
      detailUz: 'Gap yoki matn oxiriga nuqta (.), undov (!) yoki so‘roq (?) qo‘ying.',
    });
  }

  // 5. Missing space after punctuation or repeated words (non-blocking hints)
  if (/[.,!?][A-Za-z]/.test(trimmed)) {
    issues.push({
      code: 'punctuation_space',
      severity: 'hint',
      labelUz: 'Tinish belgisidan keyin bo‘sh joy',
      detailUz: 'Nuqta yoki verguldan keyin bitta bo‘sh joy qoldiring.',
    });
  }

  const repeated = trimmed.match(/\b([a-zA-Z]+)\s+\1\b/i);
  if (repeated) {
    issues.push({
      code: 'repeated_word',
      severity: 'hint',
      labelUz: 'Takrorlangan so‘z',
      detailUz: `"${repeated[1]}" so‘zi ketma-ket ikki marta yozilgan.`,
      example: repeated[0],
    });
  }

  // 6. Gentle A1/A2 word-order / missing "be" verb hint (advisory only)
  if (task.stage === 'A1' || task.stage === 'A2') {
    const missingBe = trimmed.match(/\bI\s+(happy|tired|busy|ready|hungry|a\s+student|from)\b/i);
    if (missingBe) {
      issues.push({
        code: 'missing_be_verb',
        severity: 'hint',
        labelUz: '"am" fe’li tushib qolgan bo‘lishi mumkin',
        detailUz: `"${missingBe[0]}" o‘rniga "I am ${missingBe[1]}" shaklini tekshirib ko‘ring.`,
        example: missingBe[0],
      });
    }
  }

  // 7. Required words / flexible alternatives
  if (task.requiredAnyOf && task.requiredAnyOf.length > 0) {
    const lower = trimmed.toLowerCase();
    for (const group of task.requiredAnyOf) {
      if (group.length === 0) continue;
      const matched = group.some(alt => containsPhrase(lower, alt));
      if (!matched) {
        const preview = group.slice(0, 4).join(' / ');
        issues.push({
          code: 'missing_target_word',
          severity: 'error',
          labelUz: 'Tavsiya etilgan so‘z/bog‘lovchi yetishmayapti',
          detailUz: `Matnda quyidagilardan kamida bittasini ishlating: ${preview}`,
        });
      }
    }
  }

  const hasError = issues.some(i => i.severity === 'error');
  return {
    passed: !hasError,
    words,
    sentences: sentences.length,
    issues,
    cannotCheckUz: OFFLINE_CANNOT_CHECK_UZ,
  };
}

/** Returns how many tasks in a stage are passed and total tasks in that stage. */
export function stageProgress(
  writing: WritingState,
  stage: WritingStage,
  tasks: readonly {id: string; stage: WritingStage}[],
): {passed: number; total: number; complete: boolean} {
  const inStage = tasks.filter(t => t.stage === stage);
  const completed = writing.completedTasks ?? {};
  const passed = inStage.filter(t => completed[t.id]?.passed).length;
  return {passed, total: inStage.length, complete: inStage.length > 0 && passed >= inStage.length};
}

/** A stage is unlocked if it's A1 or the previous stage is complete. */
export function isStageUnlocked(
  writing: WritingState,
  stage: WritingStage,
  tasks: readonly {id: string; stage: WritingStage}[],
): boolean {
  const idx = WRITING_STAGES.indexOf(stage);
  if (idx <= 0) return true;
  const prev = WRITING_STAGES[idx - 1];
  return stageProgress(writing, prev, tasks).complete;
}

/**
 * A task is accessible if its stage is unlocked OR the learner already has a saved draft
 * or submission for it (preserving compatibility with existing saved work).
 */
export function isTaskAccessible(
  writing: WritingState,
  task: {id: string; stage: WritingStage},
  tasks: readonly {id: string; stage: WritingStage}[],
): boolean {
  if (isStageUnlocked(writing, task.stage, tasks)) return true;
  if (writing.drafts[task.id]?.text) return true;
  if (writing.submissions.some(s => s.taskId === task.id)) return true;
  return false;
}

export type HintLevel = 'full' | 'light' | 'none';

/** Hints & sentence starters fade as the learner passes more tasks in the stage. */
export function hintLevelForStage(
  writing: WritingState,
  stage: WritingStage,
  tasks: readonly {id: string; stage: WritingStage}[],
): HintLevel {
  const {passed} = stageProgress(writing, stage, tasks);
  if (passed === 0) return 'full';
  if (passed === 1) return 'light';
  return 'none';
}
