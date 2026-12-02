import {
  PLACEMENT_QUESTIONS,
  type CefrLevel,
  type PlacementQuestion,
  type PlacementSkill,
} from '../content/placementTest';

export type PlacementAnswers = readonly (number | null | undefined)[] | Readonly<Record<string, number | null | undefined>>;

export interface RoadmapStep {
  id: string;
  dailyMinutes: number;
  targetSkill: PlacementSkill | 'all';
  titleEn: string;
  titleUz: string;
  actionEn: string;
  actionUz: string;
}

export interface MissedQuestion {
  question: PlacementQuestion;
  selectedIndex: number | null;
}

export interface PlacementResult {
  overallBand: number;
  cefr: CefrLevel;
  skillBands: Record<PlacementSkill, number>;
  weakestSkill: PlacementSkill;
  roadmap: RoadmapStep[];
  correctCount: number;
  totalCount: number;
  missed: MissedQuestion[];
}

const SKILLS: readonly PlacementSkill[] = ['vocab', 'grammar', 'reading', 'listening'];

export const SKILL_LABELS: Record<PlacementSkill, {en: string; uz: string}> = {
  vocab: {en: 'Vocabulary', uz: "So'z boyligi"},
  grammar: {en: 'Grammar & Trap Radar', uz: 'Grammatika va xato tuzoqlari'},
  reading: {en: 'Reading (T/F/NG)', uz: "O'qish (True/False/Not Given)"},
  listening: {en: 'Listening & Paraphrase', uz: "Tinglab tushunish va ma'nodoshlik"},
};

function roundToHalfBand(raw: number): number {
  const clamped = Math.min(9.0, Math.max(4.0, raw));
  return Math.round(clamped * 2) / 2;
}

function bandFromWeights(earned: number, total: number): number {
  if (total <= 0 || earned <= 0) return 4.0;
  if (earned >= total) return 9.0;
  return roundToHalfBand(4.0 + 5.0 * (earned / total));
}

export function bandToCefr(band: number): CefrLevel {
  if (band >= 8.5) return 'C2';
  if (band >= 7.0) return 'C1';
  if (band >= 5.5) return 'B2';
  if (band >= 4.5) return 'B1';
  return 'A2';
}

function readAnswer(answers: PlacementAnswers, q: PlacementQuestion, index: number): number | null {
  const raw = Array.isArray(answers) ? answers[index] : (answers as Readonly<Record<string, number | null | undefined>>)[q.id];
  return typeof raw === 'number' && Number.isInteger(raw) ? raw : null;
}

function weakestSkillAction(skill: PlacementSkill, band: number): RoadmapStep {
  const focusMinutes = band < 5.5 ? 20 : 15;
  switch (skill) {
    case 'vocab':
      return {
        id: 'step-weak-vocab',
        dailyMinutes: focusMinutes,
        targetSkill: 'vocab',
        titleEn: 'Daily Collocation & Academic Word Drill',
        titleUz: "Har kuni so'z juftliklari va akademik so'zlar mashqi",
        actionEn: 'Review 10 high-frequency IELTS collocations with spaced repetition (e.g., make a decision, alleviate congestion).',
        actionUz:
          "Har kuni 10 ta IELTS so'z juftligini takrorlang (masalan, 'do a decision' emas, 'make a decision'). So'zlarni alohida emas, gap ichida yodlang.",
      };
    case 'grammar':
      return {
        id: 'step-weak-grammar',
        dailyMinutes: focusMinutes,
        targetSkill: 'grammar',
        titleEn: 'Uzbek-to-English Trap Radar & Sentence Building',
        titleUz: "O'zbekcha tarjima tuzoqlaridan qochish mashqi",
        actionEn: 'Practise 5 sentences focusing on be-verbs, zero-preposition verbs (discuss, enter), and Band 8+ inversion.',
        actionUz:
          "Har kuni 5 ta gapda o'zbek tilidan to'g'ridan-to'g'ri tarjima xatolarini tekshiring ('is/are'ni tushirmaslik, 'discuss about' demaslik).",
      };
    case 'reading':
      return {
        id: 'step-weak-reading',
        dailyMinutes: focusMinutes,
        targetSkill: 'reading',
        titleEn: 'True / False / Not Given Precision Practice',
        titleUz: "True / False / Not Given matn tahlili",
        actionEn: 'Read 1 short academic paragraph daily and underline exact evidence before choosing FALSE vs NOT GIVEN.',
        actionUz:
          "Kuniga 1 ta qisqa matn o'qing. Matnda teskari fakt bo'lsa FALSE, umuman aytilmagan bo'lsa NOT GIVEN deb belgilashni mashq qiling.",
      };
    case 'listening':
      return {
        id: 'step-weak-listening',
        dailyMinutes: focusMinutes,
        targetSkill: 'listening',
        titleEn: 'Paraphrase & Distractor Spotter',
        titleUz: "Ma'nodosh iboralar va chalg'ituvchi so'zlarni tutish",
        actionEn: 'Listen to 1 short clip and note every self-correction ("actually...", "pushed back") and its paraphrase.',
        actionUz:
          "Har kuni 1 ta qisqa audio eshiting va gapiruvchi fikrini o'zgartiradigan so'zlarga ('well, actually...', 'except...') diqqat qiling.",
      };
  }
}

function buildRoadmap(overallBand: number, weakestSkill: PlacementSkill): RoadmapStep[] {
  const steps: RoadmapStep[] = [weakestSkillAction(weakestSkill, overallBand)];

  if (overallBand < 5.5) {
    steps.push({
      id: 'step-core-foundation',
      dailyMinutes: 15,
      targetSkill: 'all',
      titleEn: 'Core Sentence & High-Frequency Vocabulary Foundation',
      titleUz: "Asosiy gap tuzilishi va kundalik so'zlar poydevori",
      actionEn: 'Complete 1 guided lesson and 10 spaced-review cards every day to lock in A2-B1 accuracy.',
      actionUz:
        "Har kuni 1 ta dars va 10 ta takrorlash kartasini bajaring. Maqsad — oddiy gaplarni xatosiz va tez tuzishni odat qilish.",
    });
  } else if (overallBand < 7.0) {
    steps.push({
      id: 'step-b2-bridge',
      dailyMinutes: 15,
      targetSkill: 'all',
      titleEn: 'Band 7.0+ Paraphrase & Error-Free Complex Sentences',
      titleUz: "Band 7.0+ uchun murakkab gaplar va ma'nodoshlik",
      actionEn: 'Write 3 complex sentences daily using connectors (while, despite, not only) and review your spaced cards.',
      actionUz:
        "Har kuni bog'lovchilar ('while', 'despite', 'not only') bilan 3 ta murakkab gap tuzing va takrorlash kartalarini o'z vaqtida bajaring.",
    });
  } else {
    steps.push({
      id: 'step-band9-polish',
      dailyMinutes: 15,
      targetSkill: 'all',
      titleEn: 'Band 8.5–9.0 Precision & Nuance',
      titleUz: "Band 8.5–9.0 uchun aniqlik va nozik ma'nolar",
      actionEn: 'Practise C1–C2 academic collocations, subtle modifiers, and timed IELTS Task 2 / Reading drills.',
      actionUz:
        "C1–C2 darajadagi aniq so'zlar, nozik ma'no farqlari va vaqt bilan chegaralangan IELTS mashqlarini bajaring.",
    });
  }

  steps.push({
    id: 'step-srs-habit',
    dailyMinutes: 10,
    targetSkill: 'all',
    titleEn: 'Adaptive Spaced Review (FSRS)',
    titleUz: "Aqlli takrorlash (unutilishdan oldin mustahkamlash)",
    actionEn: 'Clear your due review queue every morning so hard items return sooner and mastered items stay effortless.',
    actionUz:
      "Har kuni ertalab takrorlash navbatini bo'shating — qiyin so'zlar tezroq qaytadi, yaxshi bilganlaringiz esa kamroq vaqt oladi.",
  });

  return steps;
}

export function scorePlacement(
  answers: PlacementAnswers,
  questions: readonly PlacementQuestion[] = PLACEMENT_QUESTIONS,
): PlacementResult {
  let totalWeight = 0;
  let earnedWeight = 0;
  let correctCount = 0;
  const missed: MissedQuestion[] = [];

  const skillTotals: Record<PlacementSkill, {earned: number; total: number}> = {
    vocab: {earned: 0, total: 0},
    grammar: {earned: 0, total: 0},
    reading: {earned: 0, total: 0},
    listening: {earned: 0, total: 0},
  };

  questions.forEach((q, idx) => {
    const selected = readAnswer(answers, q, idx);
    const isCorrect = selected === q.correctIndex;
    totalWeight += q.bandWeight;
    skillTotals[q.skill].total += q.bandWeight;

    if (isCorrect) {
      earnedWeight += q.bandWeight;
      skillTotals[q.skill].earned += q.bandWeight;
      correctCount += 1;
    } else {
      missed.push({question: q, selectedIndex: selected});
    }
  });

  const overallBand = bandFromWeights(earnedWeight, totalWeight);
  const cefr = bandToCefr(overallBand);

  const skillBands: Record<PlacementSkill, number> = {
    vocab: bandFromWeights(skillTotals.vocab.earned, skillTotals.vocab.total),
    grammar: bandFromWeights(skillTotals.grammar.earned, skillTotals.grammar.total),
    reading: bandFromWeights(skillTotals.reading.earned, skillTotals.reading.total),
    listening: bandFromWeights(skillTotals.listening.earned, skillTotals.listening.total),
  };

  let weakestSkill: PlacementSkill = SKILLS[0];
  for (const skill of SKILLS) {
    if (skillBands[skill] < skillBands[weakestSkill]) {
      weakestSkill = skill;
    }
  }

  const roadmap = buildRoadmap(overallBand, weakestSkill);

  return {
    overallBand,
    cefr,
    skillBands,
    weakestSkill,
    roadmap,
    correctCount,
    totalCount: questions.length,
    missed,
  };
}
