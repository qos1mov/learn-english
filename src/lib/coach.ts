export type CoachTone = 'strict' | 'praise' | 'neutral';

export type CoachReason =
  | 'low_effort'
  | 'tab_leaving'
  | 'too_fast'
  | 'low_accuracy'
  | 'good_work'
  | 'streak'
  | 'idle';

export interface CoachInput {
  openSeconds: number;
  activeSeconds: number;
  timesLeft: number;
  answers: number;
  correctAnswers: number;
  tooFastAnswers: number;
  streak?: number;
}

export interface CoachFeedback {
  tone: CoachTone;
  badge: string;
  message: string;
  nextStep: string;
  reasons: CoachReason[];
}

function clampNonNeg(n: number): number {
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

/**
 * Rule-based Strict Uzbek Coach.
 * Blunt and sarcastic about weak study habits/effort (never insulting the person),
 * and crisp, earned praise when genuine work or streak + active time is shown.
 */
export function buildCoachFeedback(input: CoachInput): CoachFeedback {
  const openSeconds = clampNonNeg(input.openSeconds);
  const activeSeconds = Math.min(openSeconds, clampNonNeg(input.activeSeconds));
  const timesLeft = clampNonNeg(input.timesLeft);
  const answers = clampNonNeg(input.answers);
  const correctAnswers = Math.min(answers, clampNonNeg(input.correctAnswers));
  const tooFastAnswers = Math.min(answers, clampNonNeg(input.tooFastAnswers));
  const streak = clampNonNeg(input.streak ?? 0);

  const accuracy = answers > 0 ? Math.round((correctAnswers / answers) * 100) : null;

  const lowEffort = openSeconds > 180 && activeSeconds < 120;
  const tabLeaving = timesLeft >= 3;
  const tooFast = tooFastAnswers >= 2;
  const lowAccuracy = accuracy !== null && accuracy < 60;

  const strictReasons: CoachReason[] = [];
  const strictLines: string[] = [];

  if (lowEffort) {
    strictReasons.push('low_effort');
    const openMin = Math.max(1, Math.round(openSeconds / 60));
    strictLines.push(
      `Ilovani ${openMin} daqiqa ochib qo‘yish bilan til o‘rganilib qolmaydi — haqiqiy faol vaqt bor-yo‘g‘i ${activeSeconds} soniya.`,
    );
  }
  if (tabLeaving) {
    strictReasons.push('tab_leaving');
    strictLines.push(
      `Mashq paytida ${timesLeft} marta boshqa tabga chiqib ketish diqqatni bo‘ladi — yarim chalg‘ib o‘qish vaqtni bekor ketkazadi.`,
    );
  }
  if (tooFast) {
    strictReasons.push('too_fast');
    strictLines.push(
      `${tooFastAnswers} ta savolni 1.5 soniyadan tez bosish — bu o‘ylash emas, shunchaki taxmin qilish.`,
    );
  }
  if (lowAccuracy) {
    strictReasons.push('low_accuracy');
    strictLines.push(
      `Aniqlik ${accuracy}% — shoshilmasdan qoida va misollarni o‘qimasangiz, natija joyidan siljimaydi.`,
    );
  }

  if (strictReasons.length > 0) {
    let nextStep = 'Chalg‘imasdan kamida 5 daqiqa faol mashq bajaring.';
    if (lowAccuracy || tooFast) {
      nextStep = 'Har bir savolga kamida 3–4 soniya o‘ylab javob bering va xatolarni qayta ko‘ring.';
    } else if (tabLeaving) {
      nextStep = 'Boshqa tab va bildirishnomalarni yopib, 5 daqiqa faqat bitta mashqqa diqqat qiling.';
    }

    return {
      tone: 'strict',
      badge: 'Qattiqqo‘l murabbiy',
      message: strictLines.slice(0, 3).join(' '),
      nextStep,
      reasons: strictReasons,
    };
  }

  const goodWork = accuracy !== null && accuracy >= 85 && activeSeconds >= 300;
  const goodStreak = streak >= 3 && activeSeconds >= 120;

  if (goodWork || goodStreak) {
    const reasons: CoachReason[] = [];
    if (goodWork) reasons.push('good_work');
    if (goodStreak) reasons.push('streak');

    let message: string;
    if (goodWork && goodStreak) {
      message = `Zo‘r intizom: ${streak} kunlik seriya va ${accuracy}% aniqlik bilan haqiqiy mehnat ko‘rinyapti.`;
    } else if (goodWork) {
      const activeMin = Math.round(activeSeconds / 60);
      message = `${accuracy}% aniqlik va ${activeMin} daqiqalik faol mashq — mana shunday halol mehnat natija beradi.`;
    } else {
      message = `${streak} kunlik uzluksiz seriya va real faol vaqt — tempni tushirmang.`;
    }

    return {
      tone: 'praise',
      badge: 'Yaxshi natija',
      message,
      nextStep: 'Tempni saqlab, keyingi darsni yakunlang yoki AI ustoz bilan xatolarni mustahkamlang.',
      reasons,
    };
  }

  if (answers === 0 && activeSeconds < 30) {
    return {
      tone: 'neutral',
      badge: 'Murabbiy eslatmasi',
      message: 'Bugungi mashqlar hali boshlanmagan. O‘qishni boshlash uchun bitta qisqa dars kifoya.',
      nextStep: 'Bugungi birinchi darsni boshlang va diqqat bilan bajaring.',
      reasons: ['idle'],
    };
  }

  return {
    tone: 'neutral',
    badge: 'Murabbiy nazorati',
    message: 'Hozircha temp yomon emas, lekin natijani mustahkamlash uchun faol vaqt va aniqlikni oshirish kerak.',
    nextStep: 'Kamida 5 daqiqa faol mashq va 85%+ aniqlikni maqsad qiling.',
    reasons: [],
  };
}
