export type PlacementSkill = 'vocab' | 'grammar' | 'reading' | 'listening';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface PlacementQuestion {
  id: string;
  skill: PlacementSkill;
  cefr: CefrLevel;
  bandWeight: number;
  /** Optional short reading passage or spoken transcript shown above the question. */
  passage?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanationUz: string;
}

export const PLACEMENT_QUESTIONS: readonly PlacementQuestion[] = [
  // 1-3: Vocabulary (A1 -> C2)
  {
    id: 'pq-vocab-1',
    skill: 'vocab',
    cefr: 'A2',
    bandWeight: 4.5,
    question: 'Choose the natural word: "I need to ___ a decision before Friday."',
    options: ['do', 'make', 'create', 'take'],
    correctIndex: 1,
    explanationUz:
      "O'zbek tilida 'qaror qilmoq' deyilgani uchun ko'pchilik 'do a decision' deb xato qiladi. Ingliz tilida esa doim 'make a decision' (qaror qabul qilmoq) juftligi ishlatiladi.",
  },
  {
    id: 'pq-vocab-2',
    skill: 'vocab',
    cefr: 'B2',
    bandWeight: 6.5,
    question: 'Choose the best academic word: "Better public transport can help ___ traffic congestion in big cities."',
    options: ['alleviate', 'cancel', 'avoid', 'erase'],
    correctIndex: 0,
    explanationUz:
      "'Alleviate' — muammoni butunlay yo'q qilmasdan, uni yengillashtirish va kamaytirish degani. IELTS yozish va o'qishda 'reduce' o'rniga shu so'zni qo'llash ballni oshiradi.",
  },
  {
    id: 'pq-vocab-3',
    skill: 'vocab',
    cefr: 'C2',
    bandWeight: 8.5,
    question: 'Choose the most precise word: "The scientist’s evidence was ___, leaving no room for doubt."',
    options: ['tentative', 'ambiguous', 'unequivocal', 'superficial'],
    correctIndex: 2,
    explanationUz:
      "'Unequivocal' — mutlaqo aniq, ikki xil tushunib bo'lmaydigan degani. 'No room for doubt' (shubhaga o'rin yo'q) iborasi aynan shu kuchli so'zni talab qiladi.",
  },

  // 4-6: Grammar / Uzbek-interference Trap Radar
  {
    id: 'pq-grammar-1',
    skill: 'grammar',
    cefr: 'A1',
    bandWeight: 4.0,
    question: 'Pick the correct sentence:',
    options: [
      'She a doctor at a hospital in Tashkent.',
      'She is a doctor at a hospital in Tashkent.',
      'She is doctor at a hospital in Tashkent.',
      'She are a doctor at a hospital in Tashkent.',
    ],
    correctIndex: 1,
    explanationUz:
      "O'zbek tilida 'U shifokor' deymiz va 'bo'lmoq' so'zini tushirib qoldiramiz. Ingliz tilida esa 'is' bo'lmasa gap buziladi. Shuningdek, yakka kasb oldidan 'a' qo'yish shart.",
  },
  {
    id: 'pq-grammar-2',
    skill: 'grammar',
    cefr: 'B1',
    bandWeight: 6.0,
    question: 'Spot the natural sentence without translation traps:',
    options: [
      'We discussed about the new plan for two hours.',
      'We discussed the new plan for two hours.',
      'We discussed on the new plan for two hours.',
      'We were discuss the new plan for two hours.',
    ],
    correctIndex: 1,
    explanationUz:
      "O'zbekcha 'reja haqida muhokama qildik' deb tarjima qilib, ko'pchilik 'discussed about' yozadi. Aslida 'discuss' so'zining ichida 'haqida' ma'nosi bor — unga 'about' kerak emas.",
  },
  {
    id: 'pq-grammar-3',
    skill: 'grammar',
    cefr: 'C1',
    bandWeight: 8.0,
    question: 'Complete for Band 8+ sentence variety: "Not only ___ the deadline, but the team also cut costs by 15%."',
    options: ['they met', 'did they meet', 'they did meet', 'met they'],
    correctIndex: 1,
    explanationUz:
      "Gap boshida 'Not only' (nafaqat) kelsa, gapning birinchi qismi savol tartibida tuziladi: yordamchi so'z 'did' egadan oldinga chiqadi ('did they meet').",
  },

  // 7-9: Mini-Reading (True / False / Not Given)
  {
    id: 'pq-reading-1',
    skill: 'reading',
    cefr: 'B1',
    bandWeight: 5.5,
    passage:
      'In 2023, the city library extended its opening hours until 10 p.m. on weekdays. As a result, evening visits by university students doubled within three months.',
    question: 'Statement: More university students started using the library in the evening after hours were extended.',
    options: ['TRUE', 'FALSE', 'NOT GIVEN'],
    correctIndex: 0,
    explanationUz:
      "Matnda talabalarning kechki tashriflari ikki baravar oshgani ('doubled') yozilgan. Bu 'ko'proq talaba foydalana boshladi' degan fikrni 100% tasdiqlaydi — demak TRUE.",
  },
  {
    id: 'pq-reading-2',
    skill: 'reading',
    cefr: 'B2',
    bandWeight: 7.0,
    passage:
      'A survey of 400 remote workers showed that while many appreciated flexible hours, roughly a third struggled to separate work from rest at home.',
    question: 'Statement: Every remote worker in the survey found it easy to balance work and rest.',
    options: ['TRUE', 'FALSE', 'NOT GIVEN'],
    correctIndex: 1,
    explanationUz:
      "IELTS Reading tuzog'i: savolda 'Every' (hammasi) deyilgan, matnda esa uchdan bir qismi ('roughly a third') qiynalgani yozilgan. Matnga teskari bo'lgani uchun javob FALSE.",
  },
  {
    id: 'pq-reading-3',
    skill: 'reading',
    cefr: 'C1',
    bandWeight: 8.5,
    passage:
      'The Samarkand solar project was funded by an international green bond and connected to the national grid ahead of schedule in autumn 2024.',
    question: 'Statement: The Samarkand solar project cost less money than originally planned.',
    options: ['TRUE', 'FALSE', 'NOT GIVEN'],
    correctIndex: 2,
    explanationUz:
      "Matnda loyiha vaqtidan oldin ('ahead of schedule') bitgani aytilgan, lekin narxi arzonroq tushgani yoki qimmatlashgani haqida hech narsa deyilmagan. Taxmin qilmaymiz — NOT GIVEN.",
  },

  // 10-12: Mini-Listening / Paraphrase
  {
    id: 'pq-listening-1',
    skill: 'listening',
    cefr: 'B1',
    bandWeight: 5.0,
    passage:
      'Speaker: "I’d love to join Friday’s workshop, except I have a dentist appointment at 3 p.m., so I’ll watch the recording instead."',
    question: 'What does the speaker mean?',
    options: [
      'They will attend the workshop on Friday afternoon.',
      'They will watch the session later because of another appointment.',
      'They cancelled their dentist appointment for the workshop.',
      'They do not want to watch the recording.',
    ],
    correctIndex: 1,
    explanationUz:
      "Gapiruvchi juma kuni borishni xohlashini aytdi, lekin 'except' (ammo) so'zidan keyin tish shifokori borligini va yozuvni keyin ko'rishini aytdi. IELTS Listeningda 'ammo'dan keyingi qism hal qiluvchi bo'ladi.",
  },
  {
    id: 'pq-listening-2',
    skill: 'listening',
    cefr: 'B2',
    bandWeight: 7.0,
    passage:
      'Speaker: "Initially we planned to launch the app in March — well, actually, due to server testing, we pushed it back by six weeks."',
    question: 'Which statement accurately paraphrases the speaker?',
    options: [
      'The app was released six weeks earlier than expected.',
      'The launch was delayed beyond the original date.',
      'Server testing was skipped to launch in March.',
      'The app launch was cancelled permanently.',
    ],
    correctIndex: 1,
    explanationUz:
      "IELTS Listeningning eng mashhur tuzog'i — o'zini tuzatish ('well, actually...'). Avval mart deyildi, keyin esa 'pushed it back' (orqaga surdik / kechiktirdik) deb o'zgartirildi.",
  },
  {
    id: 'pq-listening-3',
    skill: 'listening',
    cefr: 'C2',
    bandWeight: 9.0,
    passage:
      'Speaker: "While the policy looks promising on paper, its real-world impact hinges entirely on local enforcement, which remains patchy at best."',
    question: 'Which option best matches the speaker’s point?',
    options: [
      'The policy has already succeeded everywhere.',
      'Whether the policy works depends on how consistently it is applied locally.',
      'Local enforcement is strong enough to guarantee success.',
      'The policy looks weak even on paper.',
    ],
    correctIndex: 1,
    explanationUz:
      "'Hinges entirely on' — to'liq shunga bog'liq degani, 'patchy at best' esa joylarda turlicha va beqaror ekanini bildiradi. Demak, natija mahalliy ijroga bog'liq.",
  },
];
