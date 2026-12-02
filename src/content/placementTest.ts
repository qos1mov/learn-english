/**
 * Staged, A1-first placement bank (ROADMAP section 4, Phase 2).
 * Stage A: A1 anchors with Uzbek instructions. Stage B: A1/A2 basics.
 * Stage C: adaptive bands A2 -> C2; a band opens only after the band below passes.
 * Items in stage C were reviewed in the earlier IELTS diagnostic; A/B items are new.
 */
export type PlacementSkill = 'vocab' | 'grammar' | 'reading' | 'listening';
export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type PlacementStage = 'A' | 'B' | 'C';

export interface PlacementQuestion {
  id: string;
  stage: PlacementStage;
  skill: PlacementSkill;
  cefr: CefrLevel;
  /** Uzbek instruction shown above the question (always present on stages A and B). */
  instructionUz?: string;
  /** Optional English text played as audio; the question text is shown only when sound is unavailable. */
  audioText?: string;
  /** Optional short reading passage or spoken transcript shown above the question. */
  passage?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanationUz: string;
}

export const PLACEMENT_VERSION = 2;

export const STAGE_A: readonly PlacementQuestion[] = [
  {id: 'pa-hello', stage: 'A', skill: 'vocab', cefr: 'A1', instructionUz: "Inglizcha so'zning ma'nosini tanlang.", question: 'Hello', options: ['Salom', 'Xayr', 'Rahmat', 'Ha'], correctIndex: 0, explanationUz: "'Hello' — salomlashish so'zi: 'Salom'."},
  {id: 'pa-you', stage: 'A', skill: 'vocab', cefr: 'A1', instructionUz: "Inglizcha so'zning ma'nosini tanlang.", question: 'you', options: ['men', 'u', 'sen / siz', 'biz'], correctIndex: 2, explanationUz: "'you' — 'sen' yoki 'siz'. 'I' — 'men', 'we' — 'biz'."},
  {id: 'pa-name', stage: 'A', skill: 'grammar', cefr: 'A1', instructionUz: "'Mening ismim Aziz.' gapining inglizchasini tanlang.", question: 'Mening ismim Aziz.', options: ['I name Aziz.', 'My name is Aziz.', 'My name Aziz.', 'Me name is Aziz.'], correctIndex: 1, explanationUz: "Inglizchada 'is' (bo'lmoq) tushib qolmaydi: 'My name is Aziz.'"},
  {id: 'pa-listen-morning', stage: 'A', skill: 'listening', cefr: 'A1', instructionUz: "Tinglang va ma'nosini tanlang. Ovoz bo'lmasa, yozuvni o'qing.", audioText: 'Good morning', question: 'Good morning', options: ['Xayrli tong', 'Xayrli tun', 'Rahmat', 'Kechirasiz'], correctIndex: 0, explanationUz: "'Good morning' — ertalabki salom: 'Xayrli tong'."},
  {id: 'pa-iam', stage: 'A', skill: 'grammar', cefr: 'A1', instructionUz: "'Men talabaman.' gapining to'g'ri inglizchasini tanlang.", question: 'Men talabaman.', options: ['I is a student.', 'I are a student.', 'I am a student.', 'I student.'], correctIndex: 2, explanationUz: "'I' bilan doim 'am' ishlatiladi: 'I am a student.'"},
];

export const STAGE_B: readonly PlacementQuestion[] = [
  {id: 'pb-she-is', stage: 'B', skill: 'grammar', cefr: 'A1', instructionUz: "Bo'sh joyga mos so'zni tanlang.", question: 'She ___ a teacher.', options: ['am', 'is', 'are', 'be'], correctIndex: 1, explanationUz: "'he / she / it' bilan 'is' ishlatiladi."},
  {id: 'pb-they-are', stage: 'B', skill: 'grammar', cefr: 'A1', instructionUz: "Bo'sh joyga mos so'zni tanlang.", question: 'They ___ from Tashkent.', options: ['is', 'am', 'are', 'be'], correctIndex: 2, explanationUz: "'we / you / they' bilan 'are' ishlatiladi."},
  {id: 'pb-an', stage: 'B', skill: 'grammar', cefr: 'A1', instructionUz: "Bo'sh joyga mos so'zni tanlang.", question: 'I have ___ apple.', options: ['a', 'an', 'the two', '—'], correctIndex: 1, explanationUz: "Unli tovush bilan boshlanadigan so'z oldidan 'an' keladi: 'an apple'."},
  {id: 'pb-plays', stage: 'B', skill: 'grammar', cefr: 'A2', instructionUz: "Bo'sh joyga mos so'zni tanlang.", question: 'He ___ football every Sunday.', options: ['play', 'plays', 'playing', 'is play'], correctIndex: 1, explanationUz: "Present Simple'da 'he / she / it' bilan fe'lga -s qo'shiladi: 'He plays'."},
  {id: 'pb-question', stage: 'B', skill: 'grammar', cefr: 'A2', instructionUz: "To'g'ri savolni tanlang.", question: 'Siz qayerda yashaysiz?', options: ['Where you live?', 'Where do you live?', 'Where you do live?', 'You live where do?'], correctIndex: 1, explanationUz: "Savolda yordamchi 'do' egadan oldin keladi: 'Where do you live?'"},
];

export const STAGE_C: readonly PlacementQuestion[] = [
  {id: 'pc-a2-went', stage: 'C', skill: 'grammar', cefr: 'A2', question: 'Yesterday I ___ to the market.', options: ['go', 'goed', 'went', 'going'], correctIndex: 2, explanationUz: "'Yesterday' o'tgan zamonni bildiradi; 'go' noto'g'ri fe'l, o'tgan zamoni — 'went'."},
  {id: 'pq-vocab-1', stage: 'C', skill: 'vocab', cefr: 'A2', question: 'Choose the natural word: "I need to ___ a decision before Friday."', options: ['do', 'make', 'create', 'take'], correctIndex: 1, explanationUz: "O'zbek tilida 'qaror qilmoq' deyilgani uchun ko'pchilik 'do a decision' deb xato qiladi. Ingliz tilida esa 'make a decision' ishlatiladi."},
  {id: 'pq-grammar-2', stage: 'C', skill: 'grammar', cefr: 'B1', question: 'Choose the natural sentence:', options: ['We discussed about the new plan for two hours.', 'We discussed the new plan for two hours.', 'We discussed on the new plan for two hours.', 'We were discuss the new plan for two hours.'], correctIndex: 1, explanationUz: "'discuss' so'zining ichida 'haqida' ma'nosi bor — unga 'about' kerak emas."},
  {id: 'pq-reading-1', stage: 'C', skill: 'reading', cefr: 'B1', passage: 'In 2023, the city library extended its opening hours until 10 p.m. on weekdays. As a result, evening visits by university students doubled within three months.', question: 'Statement: More university students started using the library in the evening after hours were extended.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 0, explanationUz: "Matnda kechki tashriflar ikki baravar oshgani ('doubled') yozilgan — demak TRUE."},
  {id: 'pq-listening-1', stage: 'C', skill: 'listening', cefr: 'B1', passage: 'Speaker: "I’d love to join Friday’s workshop, except I have a dentist appointment at 3 p.m., so I’ll watch the recording instead."', question: 'What does the speaker mean?', options: ['They will attend the workshop on Friday afternoon.', 'They will watch the session later because of another appointment.', 'They cancelled their dentist appointment for the workshop.', 'They do not want to watch the recording.'], correctIndex: 1, explanationUz: "'except' (ammo) dan keyingi qism hal qiluvchi: u yozuvni keyin ko'radi."},
  {id: 'pq-vocab-2', stage: 'C', skill: 'vocab', cefr: 'B2', question: 'Choose the best word: "Better public transport can help ___ traffic congestion in big cities."', options: ['alleviate', 'cancel', 'avoid', 'erase'], correctIndex: 0, explanationUz: "'Alleviate' — muammoni yengillashtirish, kamaytirish degani."},
  {id: 'pq-reading-2', stage: 'C', skill: 'reading', cefr: 'B2', passage: 'A survey of 400 remote workers showed that while many appreciated flexible hours, roughly a third struggled to separate work from rest at home.', question: 'Statement: Every remote worker in the survey found it easy to balance work and rest.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 1, explanationUz: "Savolda 'Every' (hammasi), matnda esa uchdan bir qismi qiynalgani yozilgan — FALSE."},
  {id: 'pq-listening-2', stage: 'C', skill: 'listening', cefr: 'B2', passage: 'Speaker: "Initially we planned to launch the app in March — well, actually, due to server testing, we pushed it back by six weeks."', question: 'Which statement accurately paraphrases the speaker?', options: ['The app was released six weeks earlier than expected.', 'The launch was delayed beyond the original date.', 'Server testing was skipped to launch in March.', 'The app launch was cancelled permanently.'], correctIndex: 1, explanationUz: "'pushed it back' — kechiktirdik degani."},
  {id: 'pq-grammar-3', stage: 'C', skill: 'grammar', cefr: 'C1', question: 'Complete: "Not only ___ the deadline, but the team also cut costs by 15%."', options: ['they met', 'did they meet', 'they did meet', 'met they'], correctIndex: 1, explanationUz: "Gap boshida 'Not only' kelsa, yordamchi 'did' egadan oldinga chiqadi."},
  {id: 'pq-reading-3', stage: 'C', skill: 'reading', cefr: 'C1', passage: 'The Samarkand solar project was funded by an international green bond and connected to the national grid ahead of schedule in autumn 2024.', question: 'Statement: The Samarkand solar project cost less money than originally planned.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 2, explanationUz: "Narx haqida hech narsa deyilmagan — NOT GIVEN."},
  {id: 'pq-vocab-3', stage: 'C', skill: 'vocab', cefr: 'C2', question: 'Choose the most precise word: "The scientist’s evidence was ___, leaving no room for doubt."', options: ['tentative', 'ambiguous', 'unequivocal', 'superficial'], correctIndex: 2, explanationUz: "'Unequivocal' — mutlaqo aniq, ikki xil tushunib bo'lmaydigan degani."},
  {id: 'pq-listening-3', stage: 'C', skill: 'listening', cefr: 'C2', passage: 'Speaker: "While the policy looks promising on paper, its real-world impact hinges entirely on local enforcement, which remains patchy at best."', question: 'Which option best matches the speaker’s point?', options: ['The policy has already succeeded everywhere.', 'Whether the policy works depends on how consistently it is applied locally.', 'Local enforcement is strong enough to guarantee success.', 'The policy looks weak even on paper.'], correctIndex: 1, explanationUz: "'hinges entirely on' — to'liq shunga bog'liq degani."},
];

export const ADAPTIVE_BANDS: readonly CefrLevel[] = ['A2', 'B1', 'B2', 'C1', 'C2'];

/** Every placement item, in stage order. */
export const PLACEMENT_QUESTIONS: readonly PlacementQuestion[] = [...STAGE_A, ...STAGE_B, ...STAGE_C];
