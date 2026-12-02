import type {WritingKind, WritingStage} from '../lib/writing';

export interface GuidedWordOrder {
  type: 'word-order';
  instructionUz: string;
  /** Scrambled tokens presented to the learner. */
  tokens: string[];
  /** Primary accepted sentence (case/punctuation-normalized when checking). */
  answer: string;
  alternatives?: string[];
}

export interface GuidedGapFill {
  type: 'gap-fill';
  instructionUz: string;
  /** Sentence or short paragraph with `___` placeholders. */
  template: string;
  /** Word bank chips learners can tap or type. */
  choices: string[];
  /** Acceptable answers for each `___` blank in order. */
  answers: string[][];
}

export type GuidedPractice = GuidedWordOrder | GuidedGapFill;

export interface ModelAnswer {
  text: string;
  notesUz: string[];
}

/**
 * Original practice prompts written for this app from A1 beginners to C2 / IELTS Band 9.
 * They are not official IELTS material, and the figures in Task 1 are invented for practice.
 */
export interface WritingTask {
  id: string;
  stage: WritingStage;
  kind: WritingKind;
  title: string;
  titleUz: string;
  prompt: string;
  /** Task 1 only: the data, process steps, or map comparison shown as an accessible table. */
  table?: {caption: string; columns: string[]; rows: (string | number)[][]};
  /** A short hint in Uzbek for planning. */
  tipUz: string;
  /** Short Uzbek explanation of the grammar or structure rule. */
  explanationUz: string;
  /** Original model answer with Uzbek notes explaining why it works. */
  modelAnswer: ModelAnswer;
  /** Guided practice completed before or alongside free writing. */
  guided: GuidedPractice;
  /** Sentence starters that fade out as the learner improves. */
  starters: string[];
  minWords: number;
  maxWords: number;
  targetWords: number;
  minSentences: number;
  maxSentences?: number;
  hasTimer: boolean;
  /** Groups of acceptable words/phrases: at least one from each group should appear. */
  requiredAnyOf?: string[][];
}

export const WRITING_TASKS: WritingTask[] = [
  // ========================
  // STAGE A1: One sentence at a time (no 150-word tasks, no timers)
  // ========================
  {
    id: 'a1-intro-sentence',
    stage: 'A1',
    kind: 'task2',
    title: 'Introducing yourself',
    titleUz: 'Men haqimda bitta gap',
    prompt: 'Write ONE simple sentence about yourself (your name, job, or city). Example: "I am Ali, and I am a student in Tashkent."',
    tipUz: "Faqat bitta aniq gap yozing. Gapni katta harf bilan boshlang, 'I' harfini katta yozing va oxiriga nuqta qo'ying.",
    explanationUz: "Ingliz tilida oddiy gap tartibi: Ega (I) + fe'l (am) + ma'lumot. Masalan: I am Dilnoza. O'zbek tilidan farqli o'laroq, 'am/is/are' fe'lini tushirib qoldirmang.",
    modelAnswer: {
      text: 'I am Sardor, and I am from Samarkand.',
      notesUz: [
        '"I" har doim katta harf bilan yoziladi.',
        '"am" fe’li ega ("I") dan keyin darhol keladi.',
        'Gap oxirida nuqta (.) bor.',
      ],
    },
    guided: {
      type: 'word-order',
      instructionUz: "So'zlarni to'g'ri tartibda bosib gap tuzing:",
      tokens: ['student', 'am', 'a', 'I', 'Tashkent.', 'in'],
      answer: 'I am a student in Tashkent.',
    },
    starters: ['I am ...', 'My name is ..., and I live in ...'],
    minWords: 4,
    maxWords: 20,
    targetWords: 8,
    minSentences: 1,
    maxSentences: 2,
    hasTimer: false,
    requiredAnyOf: [['i', 'my']],
  },
  {
    id: 'a1-daily-habit',
    stage: 'A1',
    kind: 'task2',
    title: 'A simple daily habit',
    titleUz: 'Kundalik bitta odat',
    prompt: 'Write ONE sentence about something you do every morning or evening. Use "every day" or a time like "at 7 o\'clock".',
    tipUz: "Oddiy hozirgi zamon (Present Simple) ishlating: I + fe'l + vaqt.",
    explanationUz: "Kundalik odatlar uchun Present Simple ishlatiladi: Ega + fe'l + to'ldiruvchi + vaqt. Masalan: I drink tea every morning.",
    modelAnswer: {
      text: 'I drink green tea every morning at seven.',
      notesUz: [
        'Fe’l ("drink") egadan ("I") keyin kelgan.',
        'Vaqt iborasi ("every morning at seven") gap oxirida turibdi.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Bo'sh joyni mos so'z bilan to'ldiring:",
      template: 'I ___ to work ___ 8 o’clock.',
      choices: ['go', 'going', 'at', 'on'],
      answers: [['go'], ['at']],
    },
    starters: ['I ... every morning.', 'I ... every evening at ...'],
    minWords: 4,
    maxWords: 20,
    targetWords: 8,
    minSentences: 1,
    maxSentences: 2,
    hasTimer: false,
    requiredAnyOf: [['every', 'at', 'morning', 'evening', 'day']],
  },
  {
    id: 'a1-like-food',
    stage: 'A1',
    kind: 'task2',
    title: 'What you like',
    titleUz: 'Yoqtirgan narsam',
    prompt: 'Write ONE sentence about a food, drink, or hobby you like, and add a short reason with "because".',
    tipUz: '"I like ... because it is ..." qolipidan foydalanishingiz mumkin.',
    explanationUz: "Sabab aytish uchun ikkita oddiy gapni 'because' bilan bog'laymiz: I like plov because it is delicious.",
    modelAnswer: {
      text: 'I like fresh bread because it is warm and tasty.',
      notesUz: [
        '"I like ..." yoqtirishni bildiradi.',
        '"because" sababni bog‘laydi.',
      ],
    },
    guided: {
      type: 'word-order',
      instructionUz: "So'zlarni to'g'ri tartibda joylashtiring:",
      tokens: ['because', 'like', 'is', 'I', 'it', 'tea', 'warm.'],
      answer: 'I like tea because it is warm.',
    },
    starters: ['I like ... because it is ...', 'I love ... because ...'],
    minWords: 5,
    maxWords: 22,
    targetWords: 9,
    minSentences: 1,
    maxSentences: 2,
    hasTimer: false,
    requiredAnyOf: [['like', 'love', 'enjoy'], ['because', 'since', 'as']],
  },

  // ========================
  // STAGE A2: 3–5 connected sentences
  // ========================
  {
    id: 'a2-daily-routine',
    stage: 'A2',
    kind: 'task2',
    title: 'My weekday morning',
    titleUz: 'Ish kuni ertalabim',
    prompt: 'Write 3 to 5 connected sentences about your weekday morning. Use sequence words such as "First", "Then", or "After that".',
    tipUz: "3–5 ta qisqa gap yozing. Harakatlar ketma-ketligini 'First', 'Then', 'After that' bilan bog'lang.",
    explanationUz: "Kundalik tartibni tasvirlaganda voqealarni vaqt tartibida yozing va 'First,', 'Then,', 'After that,' so'zlaridan keyin vergul qo'ying.",
    modelAnswer: {
      text: 'First, I wake up at 6:30 and wash my face. Then I eat a quick breakfast with my family. After that, I take the bus to university at 7:45.',
      notesUz: [
        'Uchta aniq va bog‘langan gapdan iborat.',
        '"First", "Then", "After that" tartibni ko‘rsatadi.',
        'Hamma gaplar Present Simple zamonida.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Ketma-ketlik so'zlarini joyiga qo'ying:",
      template: '___, I wake up at seven. ___, I have breakfast. ___, I leave home.',
      choices: ['First', 'Then', 'After that', 'Because'],
      answers: [['First'], ['Then', 'After that'], ['After that', 'Then', 'Finally']],
    },
    starters: ['First, I ...', 'Then I ...', 'After that, I ...'],
    minWords: 25,
    maxWords: 75,
    targetWords: 40,
    minSentences: 3,
    maxSentences: 6,
    hasTimer: false,
    requiredAnyOf: [['first', 'usually', 'every'], ['then', 'after', 'next', 'finally']],
  },
  {
    id: 'a2-last-weekend',
    stage: 'A2',
    kind: 'task2',
    title: 'Last weekend',
    titleUz: "O'tgan dam olish kunim",
    prompt: 'Write 3 to 5 sentences about what you did last weekend. Use Past Simple verbs (for example: went, visited, watched, cooked).',
    tipUz: "O'tgan zamon fe'llarini ishlating (went, saw, played, cooked). Oxirida taassurotingizni yozing.",
    explanationUz: "O'tgan voqealar uchun Past Simple ishlatiladi: went (bordim), visited (bordim/ko'rdim), stayed (qoldim), was/were (edi).",
    modelAnswer: {
      text: 'Last Saturday, I visited my grandparents in the village. We had lunch together in the garden. In the evening, I returned home and read a short book. It was a peaceful weekend.',
      notesUz: [
        'Vaqt ko‘rsatkichi ("Last Saturday") boshida aniq berilgan.',
        'Fe’llar o‘tgan zamonda: visited, had, returned, read, was.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "O'tgan zamon fe'llarini tanlang:",
      template: 'Last Sunday, I ___ to the park and ___ my friends.',
      choices: ['went', 'go', 'met', 'meet'],
      answers: [['went'], ['met']],
    },
    starters: ['Last weekend, I ...', 'In the afternoon, we ...', 'It was ...'],
    minWords: 25,
    maxWords: 80,
    targetWords: 45,
    minSentences: 3,
    maxSentences: 6,
    hasTimer: false,
    requiredAnyOf: [['last', 'yesterday', 'was', 'were', 'went', 'visited', 'played', 'watched', 'stayed', 'had']],
  },
  {
    id: 'a2-short-message',
    stage: 'A2',
    kind: 'task2',
    title: 'A short message to a friend',
    titleUz: "Do'stga qisqa xabar",
    prompt: 'Write a short message (3 to 5 sentences) to invite a friend to meet this weekend. Say where and when you want to meet.',
    tipUz: "Salomlashish, taklif, joy/vaqt va yakuniy gap yozing.",
    explanationUz: "Qisqa xabarda samimiy ohang muhim: 'Hi ...', 'Would you like to ...?', 'Let's meet at ...'.",
    modelAnswer: {
      text: 'Hi Jasur! Are you free on Saturday afternoon? Let’s meet at the central park at 4 p.m. We can walk and get some coffee. Text me back if you can come.',
      notesUz: [
        'Salomlashish va aniq taklif bor.',
        'Joy ("central park") va vaqt ("Saturday afternoon at 4 p.m.") ko‘rsatilgan.',
      ],
    },
    guided: {
      type: 'word-order',
      instructionUz: "Taklif gapini to'g'ri tuzing:",
      tokens: ['meet', 'Let’s', 'at', 'the', 'cafe', 'five.', 'at'],
      answer: 'Let’s meet at the cafe at five.',
      alternatives: ["Let's meet at the cafe at five."],
    },
    starters: ['Hi ...,', 'Would you like to ...?', 'Let’s meet at ...'],
    minWords: 25,
    maxWords: 75,
    targetWords: 40,
    minSentences: 3,
    maxSentences: 6,
    hasTimer: false,
    requiredAnyOf: [['hi', 'hello', 'dear'], ['meet', 'come', 'join', 'free']],
  },

  // ========================
  // STAGE B1: Paragraphs, linking words, emails, opinions with reasons
  // ========================
  {
    id: 'b1-email-teacher',
    stage: 'B1',
    kind: 'task2',
    title: 'A polite email to a teacher',
    titleUz: "O'qituvchiga rasmiy xat",
    prompt: 'Write a polite email (60–110 words) to your English teacher. Explain why you missed yesterday’s class and ask for the homework.',
    tipUz: "Xat tuzilishi: Salomlashish (Dear ...), sabab (I am writing to explain...), iltimos (Could you please...), xayrlashish (Best regards).",
    explanationUz: "Rasmiy yoki yarim-rasmiy xatda qisqartmalarsiz yozish, muloyim so'rov ('Could you please send me...') ishlatish va aniq yakunlash kerak.",
    modelAnswer: {
      text: 'Dear Mr. Karimov,\n\nI am writing to apologise for missing yesterday’s English lesson. Unfortunately, I had a high fever and needed to see a doctor. Could you please send me the homework and any notes from the class? I will review them carefully before our next lesson.\n\nBest regards,\nMadina',
      notesUz: [
        'Hurmat bilan murojaat va xayrlashish bor.',
        'Sabab ("because / unfortunately") va aniq iltimos ("Could you please...") berilgan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Rasmiy xat iboralarini joyiga qo'ying:",
      template: 'I am ___ to explain why I ___ yesterday’s class. ___ you please send me the homework?',
      choices: ['writing', 'wrote', 'missed', 'Could', 'Can'],
      answers: [['writing'], ['missed'], ['Could', 'Would', 'Can']],
    },
    starters: ['Dear ...,', 'I am writing to ...', 'Could you please ...?', 'Best regards,'],
    minWords: 55,
    maxWords: 140,
    targetWords: 80,
    minSentences: 4,
    hasTimer: false,
    requiredAnyOf: [['dear', 'hello'], ['please', 'could', 'would']],
  },
  {
    id: 'b1-opinion-parks',
    stage: 'B1',
    kind: 'task2',
    title: 'Why cities need green parks',
    titleUz: "Shahar bog'lari haqida fikr",
    prompt: 'Write one or two paragraphs (70–120 words) giving your opinion on why cities need more green parks. Support your view with at least two reasons and linking words.',
    tipUz: "Fikringizni boshida ayting, keyin 'First of all', 'In addition', 'For example' bilan ikki sabab keltiring.",
    explanationUz: "B1 darajasida fikrni sabab va misol bilan asoslash kerak: Fikr -> 1-sabab + misol -> 2-sabab -> xulosa.",
    modelAnswer: {
      text: 'In my opinion, every large city needs more green parks. First of all, trees clean the air and make hot summer days much cooler for residents. For example, families can walk safely in shaded areas instead of staying indoors. In addition, parks give young people and older citizens a free place to exercise and relax together. For these reasons, investing in green spaces improves everyone’s health.',
      notesUz: [
        'Aniq mavzu gapi ("In my opinion...") bilan boshlangan.',
        '"First of all", "For example", "In addition" g‘oyalarni bog‘lagan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Mos bog'lovchilarni tanlang:",
      template: 'In my opinion, parks are essential. ___, they reduce air pollution. ___, they give people a place to relax.',
      choices: ['First of all', 'In addition', 'However', 'For example'],
      answers: [['First of all'], ['In addition', 'Secondly', 'Moreover']],
    },
    starters: ['In my opinion, ...', 'First of all, ...', 'For example, ...', 'In addition, ...'],
    minWords: 60,
    maxWords: 150,
    targetWords: 90,
    minSentences: 4,
    hasTimer: false,
    requiredAnyOf: [['because', 'for example', 'first', 'in addition', 'moreover', 'therefore']],
  },
  {
    id: 'b1-compare-life',
    stage: 'B1',
    kind: 'task2',
    title: 'City life vs village life',
    titleUz: 'Shahar va qishloq hayotini solishtirish',
    prompt: 'Write a paragraph (70–130 words) comparing life in a big city and life in a village. Use contrast linking words such as "however", "while", or "on the other hand".',
    tipUz: "Ikkala joyning ham ijobiy tomonini solishtiring va kamida bitta qarama-qarshi bog'lovchi ishlating.",
    explanationUz: "Solishtirishda 'while' (bir tomondan ... esa), 'however' (biroq), 'on the other hand' (boshqa tomondan) so'zlari fikrlarni ravon bog'laydi.",
    modelAnswer: {
      text: 'Life in a big city offers more job and study opportunities than life in a village. Public transport and hospitals are also easier to reach. However, cities are often noisy, crowded, and expensive. On the other hand, villages are quiet and have cleaner air, while neighbours usually know each other well. Personally, I prefer a small city because it combines calm living with modern services.',
      notesUz: [
        'Shahar va qishloqning asosiy farqlari muvozanatli berilgan.',
        '"However", "On the other hand", "while" solishtirish uchun ishlatilgan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Qarama-qarshi bog'lovchilarni joyiga qo'ying:",
      template: 'Cities have many jobs. ___, living costs are high. Village life is quieter, ___ transport options are limited.',
      choices: ['However', 'while', 'Because', 'Also'],
      answers: [['However'], ['while', 'whereas', 'although']],
    },
    starters: ['Life in a big city ...', 'However, ...', 'On the other hand, ...'],
    minWords: 60,
    maxWords: 150,
    targetWords: 90,
    minSentences: 4,
    hasTimer: false,
    requiredAnyOf: [['however', 'while', 'whereas', 'on the other hand', 'but', 'although']],
  },

  // ========================
  // STAGE B2: IELTS Task 1 (tables/charts, process, map) & Task 2 essay structure
  // ========================
  {
    id: 't1-commute',
    stage: 'B2',
    kind: 'task1',
    title: 'How people travel to work',
    titleUz: 'Ishga borish usullari (Jadval)',
    prompt:
      'The table shows the percentage of workers in one city who used four ways of travelling to work in 2005, 2015 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.',
    table: {
      caption: 'Workers by main way of travelling to work, % (practice data)',
      columns: ['Way of travel', '2005', '2015', '2025'],
      rows: [
        ['Car', 52, 44, 31],
        ['Bus', 28, 26, 22],
        ['Metro', 12, 19, 27],
        ['Bicycle', 8, 11, 20],
      ],
    },
    tipUz: "Avval umumiy tendensiyani yozing: qaysi usul o'sdi, qaysi kamaydi. Keyin eng katta o'zgarishlarni raqamlar bilan solishtiring.",
    explanationUz: "Task 1 jadvalida 4 qism bo'lishi kerak: 1) Parafraza kirish, 2) Overview (eng katta o'sish/pasayish), 3) Kamaygan guruh raqamlari, 4) O'sgan guruh raqamlari.",
    modelAnswer: {
      text: 'The table compares the proportion of commuters using four transport modes in one city between 2005 and 2025.\n\nOverall, car and bus use declined steadily over the twenty-year period, whereas metro and bicycle commuting rose markedly. Despite its drop, the car remained the most common choice in every year shown.\n\nIn 2005, over half of all workers (52%) travelled by car, but this figure fell to 44% in 2015 and 31% by 2025. Bus use followed a gentler downward trend, decreasing from 28% to 22%.\n\nBy contrast, metro travel more than doubled from 12% in 2005 to 27% in 2025, becoming the second most popular option. Cycling also grew strongly, rising from 8% to 20% over the same period.',
      notesUz: [
        '"Overall" bilan boshlangan aniq umumiy xulosa bor.',
        'Raqamlar guruhlab solishtirilgan, barcha kataklar birma-bir sanalmagan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Overview gapini to'ldiring:",
      template: '___, car and bus use ___, whereas metro and bicycle travel ___ steadily.',
      choices: ['Overall', 'declined', 'increased', 'Because'],
      answers: [['Overall'], ['declined', 'fell', 'decreased'], ['increased', 'rose', 'grew']],
    },
    starters: ['The table compares ...', 'Overall, ...', 'In 2005, ...', 'By contrast, ...'],
    minWords: 120,
    maxWords: 260,
    targetWords: 150,
    minSentences: 6,
    hasTimer: true,
    requiredAnyOf: [['overall', 'in general', 'summary']],
  },
  {
    id: 't1-water',
    stage: 'B2',
    kind: 'task1',
    title: 'Household water use',
    titleUz: 'Uy xo‘jaligida suv sarfi (Solishtirma jadval)',
    prompt:
      'The table shows the average amount of water used per person each day for five purposes in two countries. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.',
    table: {
      caption: 'Water used per person per day, litres (practice data)',
      columns: ['Purpose', 'Country A', 'Country B'],
      rows: [
        ['Showers and baths', 48, 21],
        ['Toilet', 34, 18],
        ['Laundry', 20, 9],
        ['Cooking and drinking', 6, 5],
        ['Garden', 25, 2],
      ],
    },
    tipUz: "Ikki mamlakatni solishtiring: farq qayerda eng katta va qayerda deyarli yo'q. Har bir raqamni alohida sanab chiqmang.",
    explanationUz: "Vaqt o'zgarishi bo'lmagan jadvalda eng katta farqlarni va deyarli teng ko'rsatkichlarni ('almost identical', 'more than twice as much') ajratib ko'rsating.",
    modelAnswer: {
      text: 'The table illustrates daily per-person water consumption across five household activities in Country A and Country B.\n\nOverall, residents in Country A used substantially more water than those in Country B for nearly every activity, with bathing and toilets accounting for the largest shares in both nations.\n\nIn Country A, showers and baths consumed 48 litres per day—more than double Country B’s 21 litres. Similarly, toilet flushing used 34 litres in Country A compared with 18 litres in Country B, while laundry required 20 and 9 litres respectively.\n\nThe sharpest contrast appeared in garden use, at 25 litres in Country A versus just 2 litres in Country B. Conversely, cooking and drinking figures were nearly identical at 6 and 5 litres.',
      notesUz: [
        'Eng katta farq ("Garden") va eng kichik farq ("Cooking and drinking") alohida ajratilgan.',
        '"compared with", "while", "conversely" solishtirish uchun ishlatilgan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Solishtirma iboralarni joylashtiring:",
      template: 'Showers used 48 litres in Country A, ___ with 21 litres in Country B. Cooking figures were nearly ___.',
      choices: ['compared', 'identical', 'increased', 'overall'],
      answers: [['compared'], ['identical', 'equal', 'similar']],
    },
    starters: ['The table illustrates ...', 'Overall, ...', 'The largest difference ...', 'By contrast, ...'],
    minWords: 120,
    maxWords: 260,
    targetWords: 150,
    minSentences: 6,
    hasTimer: true,
    requiredAnyOf: [['overall', 'in general'], ['country a', 'country b']],
  },
  {
    id: 'b2-t1-process',
    stage: 'B2',
    kind: 'task1',
    title: 'How glass bottles are recycled',
    titleUz: 'Shisha idishlarni qayta ishlash (Jarayon)',
    prompt:
      'The table outlines the six stages involved in recycling used glass bottles into new containers. Summarise the information by selecting and reporting the main features. Write at least 150 words.',
    table: {
      caption: 'Glass bottle recycling process (6 stages, practice data)',
      columns: ['Stage', 'Process step', 'Detail'],
      rows: [
        ['1', 'Collection', 'Used bottles placed in street recycling bins'],
        ['2', 'Transport & sorting', 'Trucks take glass to plant; sorted by colour (clear, green, brown)'],
        ['3', 'Washing', 'High-pressure water removes labels and dirt'],
        ['4', 'Crushing', 'Clean glass crushed into small pieces (cullet)'],
        ['5', 'Melting', 'Heated in a furnace at 1,500 °C into liquid glass'],
        ['6', 'Moulding', 'Poured into moulds to form new bottles'],
      ],
    },
    tipUz: "Jarayon tasvirida majhul nisbat (Passive Voice: are collected, is washed, is heated) va tartib so'zlarini (First, Next, Subsequently, Finally) ishlating.",
    explanationUz: "Process Task 1 da 'kim qilgani' emas, 'nima sodir bo'lishi' muhim. Shuning uchun 'is/are + V3' (Passive Voice) asosiy grammatik vositadir.",
    modelAnswer: {
      text: 'The diagram outlines the six-stage process by which used glass bottles are recycled into new containers.\n\nOverall, the process is linear, beginning with household collection and ending with newly moulded bottles ready for reuse, with high-temperature melting as the key transformation step.\n\nInitially, used bottles are collected from street recycling bins and transported by truck to a processing plant. There, the glass is separated by colour into clear, green, and brown batches. Next, high-pressure water is used to wash away dirt and paper labels.\n\nOnce clean, the bottles are crushed into small fragments known as cullet. Subsequently, this cullet is heated in a furnace at 1,500 °C until it becomes liquid glass. Finally, the molten glass is poured into moulds to shape new bottles.',
      notesUz: [
        'Overviewda bosqichlar soni (6) va boshlanish/tugash nuqtasi ko‘rsatilgan.',
        'Majhul nisbat ("are collected", "is separated", "is heated") izchil ishlatilgan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Majhul nisbat va tartib so'zlarini to'ldiring:",
      template: '___, used bottles ___ collected from bins. ___, the glass is crushed into small pieces.',
      choices: ['Initially', 'are', 'is', 'Subsequently'],
      answers: [['Initially', 'First'], ['are'], ['Subsequently', 'Next', 'Then']],
    },
    starters: ['The diagram outlines ...', 'Overall, the process consists of ...', 'Initially, ...', 'Subsequently, ...', 'Finally, ...'],
    minWords: 120,
    maxWords: 260,
    targetWords: 150,
    minSentences: 6,
    hasTimer: true,
    requiredAnyOf: [['overall', 'in general'], ['first', 'initially', 'next', 'then', 'subsequently', 'finally']],
  },
  {
    id: 'b2-t1-map',
    stage: 'B2',
    kind: 'task1',
    title: 'Town centre changes (2000 vs 2025)',
    titleUz: 'Shahar markazi xaritasi (2000 va 2025)',
    prompt:
      'The table compares the layout of a town centre in 2000 and 2025. Summarise the main changes and report where features were kept, replaced, or added. Write at least 150 words.',
    table: {
      caption: 'Town centre layout comparison, 2000 vs 2025 (practice data)',
      columns: ['Area', '2000', '2025'],
      rows: [
        ['North', 'Farmland and small pond', 'Public park and playground'],
        ['Centre', 'Two-lane main road & shops', 'Pedestrian-only square & cafes'],
        ['East', 'Old factory', 'Modern apartment blocks'],
        ['West', 'Train station & car park', 'Train station (unchanged) & bus hub'],
        ['South', 'Town library', 'Town library (expanded)'],
      ],
    },
    tipUz: "Xaritada joylashuv so'zlari (in the north, in the centre, to the east) va o'zgarish fe'llarini (was replaced by, was converted into, remained unchanged) ishlating.",
    explanationUz: "Map Task 1 da o'tmishdagi o'zgarishlar uchun Past Simple Passive ('was replaced by', 'was built') va saqlanib qolgan joylar uchun 'remained unchanged' ishlatiladi.",
    modelAnswer: {
      text: 'The plans illustrate how a town centre was redeveloped between 2000 and 2025.\n\nOverall, the area shifted from an industrial and traffic-heavy centre to a greener, pedestrian-friendly space, while key public facilities such as the train station and library were retained.\n\nIn the north, farmland and a small pond were replaced by a public park and playground. Similarly, the old factory in the east was demolished to make way for modern apartment blocks. In the centre, the two-lane main road was closed to cars and converted into a pedestrian square lined with cafes.\n\nBy contrast, the train station in the west remained unchanged, although the adjacent car park became a bus hub. In the south, the town library was kept and expanded.',
      notesUz: [
        'Joylashuv (north, east, centre, west, south) aniq ko‘rsatilgan.',
        '"replaced by", "converted into", "remained unchanged" kabi xarita fe’llari ishlatilgan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Xarita o'zgarish fe'llarini tanlang:",
      template: 'The old factory in the east was ___ by apartments, while the train station ___ unchanged.',
      choices: ['replaced', 'remained', 'expanded', 'built'],
      answers: [['replaced'], ['remained']],
    },
    starters: ['The plans illustrate ...', 'Overall, ...', 'In the north, ...', 'By contrast, ...'],
    minWords: 120,
    maxWords: 260,
    targetWords: 150,
    minSentences: 6,
    hasTimer: true,
    requiredAnyOf: [['overall', 'in general'], ['north', 'south', 'east', 'west', 'centre', 'center']],
  },
  {
    id: 't2-remote-work',
    stage: 'B2',
    kind: 'task2',
    title: 'Working from home',
    titleUz: 'Masofadan ishlash (Task 2)',
    prompt:
      'More and more employees now work from home for part of the week. Do the advantages of this trend outweigh the disadvantages? Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.',
    tipUz: "Savolga aniq javob bering (afzalliklar ko'proqmi yoki yo'q) va bu fikrni kirish va xulosada takrorlang.",
    explanationUz: "Task 2 'Outweigh' savolida 4 paragraf eng qulay: Kirish (parafraza + aniq pozitsiya), 1-tana (kamchilik/qarshi tomon), 2-tana (kuchliroq afzalliklar), Xulosa.",
    modelAnswer: {
      text: 'Hybrid and remote work have become common across many industries. Although working from home can reduce spontaneous teamwork, I believe its advantages clearly outweigh the disadvantages.\n\nOne drawback of remote work is weaker daily communication. New employees, for instance, may learn slower when they cannot ask quick questions across a desk. In addition, some workers struggle to separate office hours from family time.\n\nHowever, the benefits for both staff and employers are much stronger. First, skipping daily commuting saves hours of time and lowers stress, which helps workers focus better on complex tasks. Second, companies can hire skilled specialists from any city rather than only near one office.\n\nIn conclusion, while remote work requires clear communication habits, the gains in time, flexibility, and talent access make it a net positive development.',
      notesUz: [
        'Kirishda pozitsiya aniq aytilgan ("advantages clearly outweigh").',
        'Har bir tana paragrafida bitta asosiy g‘oya va misol bor.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Pozitsiya va bog'lovchi tuzilmani to'ldiring:",
      template: '___ working from home reduces face-to-face contact, I believe the benefits ___ the drawbacks.',
      choices: ['Although', 'outweigh', 'Because', 'ignore'],
      answers: [['Although', 'While'], ['outweigh']],
    },
    starters: ['In recent years, ...', 'Although ..., I believe ...', 'One drawback is ...', 'However, the benefits ...', 'In conclusion, ...'],
    minWords: 200,
    maxWords: 450,
    targetWords: 250,
    minSentences: 10,
    hasTimer: true,
    requiredAnyOf: [['in conclusion', 'to conclude', 'overall']],
  },

  // ========================
  // STAGE C1: Argument, cohesion, paraphrasing, academic vocabulary
  // ========================
  {
    id: 't1-library',
    stage: 'C1',
    kind: 'task1',
    title: 'Library visits by age group',
    titleUz: 'Yosh guruhlari bo‘yicha kutubxona tashriflari',
    prompt:
      'The table shows how many times per year people in four age groups visited a public library, in person and online, in 2024. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.',
    table: {
      caption: 'Average library visits per person per year, 2024 (practice data)',
      columns: ['Age group', 'In person', 'Online'],
      rows: [
        ['16–24', 4, 18],
        ['25–44', 3, 12],
        ['45–64', 6, 7],
        ['65+', 11, 3],
      ],
    },
    tipUz: "Yosh oshgan sari nima o'zgarishini ko'rsating: kutubxonaga borish va onlayn foydalanish teskari yo'nalishda harakat qiladi.",
    explanationUz: "C1 darajasida teskari bog'liqlikni ('inverse relationship') aniq akademik so'zlar bilan ifodalang: 'peaks at', 'declines progressively', 'mirrors'.",
    modelAnswer: {
      text: 'The table compares annual per-person public library visits, both physical and digital, across four age brackets in 2024.\n\nOverall, there is a clear inverse relationship between age and online use: younger adults relied heavily on digital access, whereas older residents strongly favoured visiting in person.\n\nThe 16–24 cohort recorded the highest online engagement at 18 visits per year, more than four times their in-person average of 4. Digital visits fell steadily with age to 12 among 25–44-year-olds and 7 for those aged 45–64, before dropping to just 3 among people aged 65 and over.\n\nIn-person attendance showed the opposite pattern after age 25, rising from 3 visits in the 25–44 group to 6 among 45–64-year-olds and peaking at 11 for seniors.',
      notesUz: [
        '"inverse relationship" asosiy tendensiyani bir jumlada jamlaydi.',
        'Parafraza boy: "cohort", "engagement", "peaking at".',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Akademik parafraza so'zlarini tanlang:",
      template: 'Overall, there is a clear ___ relationship between age and online use, with physical visits ___ at 11 among seniors.',
      choices: ['inverse', 'peaking', 'same', 'falling'],
      answers: [['inverse', 'negative'], ['peaking']],
    },
    starters: ['The table compares ...', 'Overall, there is a clear ...', 'Conversely, ...'],
    minWords: 140,
    maxWords: 280,
    targetWords: 160,
    minSentences: 7,
    hasTimer: true,
    requiredAnyOf: [['overall', 'in general']],
  },
  {
    id: 't1-energy',
    stage: 'C1',
    kind: 'task1',
    title: 'Sources of electricity',
    titleUz: 'Elektr energiyasi manbalari',
    prompt:
      'The table shows the share of electricity a country produced from five sources in 2010 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.',
    table: {
      caption: 'Electricity produced by source, % of total (practice data)',
      columns: ['Source', '2010', '2025'],
      rows: [
        ['Coal', 46, 18],
        ['Natural gas', 30, 34],
        ['Hydro', 15, 14],
        ['Solar', 1, 21],
        ['Wind', 8, 13],
      ],
    },
    tipUz: "Manbalarni guruhlang: ko'mir keskin kamaydi, quyosh keskin oshdi, gidro deyarli o'zgarmadi.",
    explanationUz: "Ma'lumotlarni ma'no bo'yicha guruhlash (fossil fuels vs renewables) C1 Coherence & Cohesion ballini oshiradi.",
    modelAnswer: {
      text: 'The table details the percentage breakdown of electricity generation across five energy sources in 2010 and 2025.\n\nOverall, the energy mix shifted away from coal towards renewable sources, particularly solar power, while natural gas overtook coal to become the largest single contributor in 2025.\n\nCoal’s share plummeted from nearly half of total output (46%) in 2010 to 18% in 2025. Over the same period, natural gas rose modestly from 30% to 34%.\n\nAmong renewables, solar generation experienced dramatic expansion, climbing twenty-one-fold from 1% to 21%. Wind power also grew from 8% to 13%, whereas hydroelectricity remained virtually unchanged at 15% and 14%.',
      notesUz: [
        'Qazilma yoqilg‘i va qayta tiklanuvchi manbalar alohida paragraflarga guruhlangan.',
        'Aniq o‘zgarish fe’llari ("plummeted", "overtook", "remained virtually unchanged") ishlatilgan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Akademik o'zgarish fe'llarini tanlang:",
      template: 'Natural gas ___ coal to become the leading source, while hydroelectricity remained ___ unchanged.',
      choices: ['overtook', 'virtually', 'plummeted', 'never'],
      answers: [['overtook', 'surpassed'], ['virtually', 'almost', 'nearly']],
    },
    starters: ['The table details ...', 'Overall, the energy mix ...', 'Among renewables, ...'],
    minWords: 140,
    maxWords: 280,
    targetWords: 160,
    minSentences: 7,
    hasTimer: true,
    requiredAnyOf: [['overall', 'in general']],
  },
  {
    id: 't2-university-free',
    stage: 'C1',
    kind: 'task2',
    title: 'Free university education',
    titleUz: 'Bepul oliy ta’lim (Ikkala fikr)',
    prompt:
      'Some people believe that university education should be free for every student, while others think students should pay at least part of the cost. Discuss both views and give your own opinion. Write at least 250 words.',
    tipUz: "Ikkala fikrni alohida paragraflarda yoriting, o'z fikringizni esa kirishda aniq ayting.",
    explanationUz: "'Discuss both views' inshosida ikkala tomonni ham adolatli dalillang ('Proponents argue...', 'Conversely, critics contend...') va o'z pozitsiyangizni oxirigacha saqlang.",
    modelAnswer: {
      text: 'Whether higher education should be fully state-funded or partially paid by students remains widely debated. While universal free tuition promotes social mobility, I believe a shared-cost model with targeted scholarships is fairer and more sustainable.\n\nAdvocates of free university education argue that talent should not be limited by family income. When tuition fees are abolished, students from low-income households can enter professions such as medicine or engineering, benefiting the wider economy.\n\nConversely, opponents contend that free tuition for all often subsidises wealthy families at taxpayers’ expense. Furthermore, without some fee revenue, public universities may struggle to maintain laboratories and attract top researchers.\n\nIn my view, charging modest income-contingent fees while providing full grants to disadvantaged students balances equity with financial sustainability.',
      notesUz: [
        'Ikkala qarash alohida tana paragraflarida rivojlantirilgan.',
        '"Proponents/Advocates", "Conversely", "targeted scholarships" kabi C1 lug‘at ishlatilgan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Dalillash iboralarini tanlang:",
      template: '___ of free tuition argue that it widens access. ___, critics contend that it strains public budgets.',
      choices: ['Advocates', 'Conversely', 'However', 'Students'],
      answers: [['Advocates', 'Proponents', 'Supporters'], ['Conversely', 'However', 'On the other hand']],
    },
    starters: ['Whether ... remains widely debated.', 'Advocates of ... argue that ...', 'Conversely, opponents contend that ...', 'In my view, ...'],
    minWords: 220,
    maxWords: 500,
    targetWords: 260,
    minSentences: 11,
    hasTimer: true,
    requiredAnyOf: [['in conclusion', 'to conclude', 'in summary', 'in my view']],
  },
  {
    id: 't2-city-traffic',
    stage: 'C1',
    kind: 'task2',
    title: 'Traffic in large cities',
    titleUz: 'Katta shaharlarda tirbandlik',
    prompt:
      'Traffic congestion is a growing problem in many large cities. What are the main causes of this problem, and what measures could governments take to solve it? Write at least 250 words.',
    tipUz: "Bir paragrafda sabablar, ikkinchisida yechimlar. Har bir yechimni bitta sabab bilan bog'lang.",
    explanationUz: "Cause-Solution inshosida yechimlar bevosita sabablarga javob berishi kerak; 'addressing this issue', 'incentivise', 'viable alternative' kabi iboralar aniqlik beradi.",
    modelAnswer: {
      text: 'Urban traffic congestion has worsened sharply in many metropolitan areas. This essay examines the primary drivers of gridlock and proposes practical policy responses.\n\nTwo factors explain most city congestion. First, rapid urbanisation has outpaced road capacity, while unreliable public transit leaves commuters little choice but to drive private cars. Second, workplaces and schools remain heavily concentrated in central districts, creating intense peak-hour bottlenecks.\n\nGovernments can tackle these causes through coordinated investment and regulation. Expanding fast, affordable metro and bus networks offers a viable alternative to private vehicles, especially when paired with congestion charges in city centres. Additionally, encouraging staggered working hours and decentralising new business hubs can spread demand across the day.\n\nIn conclusion, reducing congestion requires both improving transit alternatives and managing peak-hour travel demand.',
      notesUz: [
        'Har bir yechim bevosita yuqoridagi sababga bog‘langan.',
        'Akademik kollokatsiyalar: "outpaced road capacity", "viable alternative", "staggered working hours".',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Sabab va yechim kollokatsiyalarini joylashtiring:",
      template: 'Expanding reliable metro lines offers a ___ alternative to cars and directly ___ peak-hour bottlenecks.',
      choices: ['viable', 'addresses', 'ignores', 'small'],
      answers: [['viable', 'practical', 'realistic'], ['addresses', 'reduces', 'eases']],
    },
    starters: ['This essay examines ...', 'Two factors explain ...', 'Governments can tackle ...', 'In conclusion, ...'],
    minWords: 220,
    maxWords: 500,
    targetWords: 260,
    minSentences: 11,
    hasTimer: true,
    requiredAnyOf: [['in conclusion', 'to conclude', 'to sum up']],
  },
  {
    id: 't2-children-phones',
    stage: 'C1',
    kind: 'task2',
    title: 'Children and smartphones',
    titleUz: 'Bolalar va smartfonlar',
    prompt:
      'Many children now own a smartphone before the age of ten. Is this a positive or a negative development? Write at least 250 words.',
    tipUz: "Pozitsiyangizni tanlang va uni ikki-uch aniq misol bilan asoslang. Umumiy gaplardan qoching.",
    explanationUz: "C1 inshoda umumiy gap ('phones are bad') o'rniga aniq mexanizmni tushuntiring: diqqat parchalanishi, uyqu sifati, yoki ota-ona nazorati ostidagi aloqa.",
    modelAnswer: {
      text: 'Smartphone ownership among children under ten has become increasingly common. While basic phones can help parents check on a child’s safety, I view unrestricted smartphone use at such an early age as a largely negative trend.\n\nThe primary concern is cognitive and social development. Algorithms designed to maximise screen time can shorten attention spans and crowd out face-to-face play, which is vital for emotional regulation. Moreover, evening exposure to bright screens and notifications frequently disrupts sleep.\n\nAdmittedly, smartphones offer educational apps and instant contact during emergencies. Nevertheless, these benefits do not require a personal smartphone before age ten; a simple call-only device or shared family tablet achieves the same safety and learning goals with far lower risk.\n\nIn conclusion, delaying personal smartphone ownership until adolescence better protects children’s focus, sleep, and social growth.',
      notesUz: [
        'Qarshi fikr tan olinib ("Admittedly... Nevertheless..."), yana o‘z pozitsiyasi kuchaytirilgan.',
        'Aniq misol va mexanizmlar keltirilgan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Muvozanatli qarshi-dalil iborasini to'ldiring:",
      template: '___, smartphones offer instant contact in emergencies. ___, a simple call-only phone achieves the same goal.',
      choices: ['Admittedly', 'Nevertheless', 'Therefore', 'First'],
      answers: [['Admittedly'], ['Nevertheless', 'However']],
    },
    starters: ['While ..., I view ...', 'The primary concern is ...', 'Admittedly, ... Nevertheless, ...', 'In conclusion, ...'],
    minWords: 220,
    maxWords: 500,
    targetWords: 260,
    minSentences: 11,
    hasTimer: true,
    requiredAnyOf: [['in conclusion', 'to conclude']],
  },

  // ========================
  // STAGE C2: Precision, hedging, style, full timed mock tests
  // ========================
  {
    id: 't2-local-shops',
    stage: 'C2',
    kind: 'task2',
    title: 'Online shopping and local shops',
    titleUz: 'Onlayn savdo va mahalliy do‘konlar (Mock)',
    prompt:
      'Online shopping is replacing many small local shops. Why is this happening, and is it a good or a bad thing for local communities? Write at least 250 words.',
    tipUz: "Savolning ikkala qismiga ham javob bering: sabablar va bu yaxshimi yoki yomonmi. Keskin umumlashtirish o'rniga 'tend to', 'may', 'arguably' kabi hedging ishlating.",
    explanationUz: "Band 8.5–9 darajasida 'always/never/everyone' kabi keskin so'zlar o'rniga ehtiyotkor akademik ifoda (hedging: 'tends to', 'may erode', 'arguably') va aniq registr ishlatiladi.",
    modelAnswer: {
      text: 'E-commerce has steadily eroded the footfall of independent neighbourhood shops. This shift is driven primarily by convenience and economies of scale, and although consumers gain lower prices, the long-term impact on local communities is largely detrimental.\n\nTwo economic forces explain why physical retailers struggle to compete. Online platforms aggregate vast inventories without paying high-street rents, allowing them to undercut local prices. Simultaneously, doorstep delivery appeals to time-pressed households, making routine trips to nearby stores seem inefficient.\n\nWhile wider choice and lower costs clearly benefit household budgets, the hollowing out of high streets carries significant social costs. Independent shops often act as informal meeting points that foster neighbourhood trust, particularly for older residents. Their closure can also reduce local employment and leave streetscapes less vibrant.\n\nIn conclusion, although online retail offers undeniable convenience, the gradual disappearance of local shops weakens community cohesion.',
      notesUz: [
        'Hedging ("largely detrimental", "often act as", "can also reduce") tabiiy Band 9 ohangini beradi.',
        'Ikkala savolga ham chuqur va muvozanatli javob berilgan.',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Hedging (ehtiyotkor akademik uslub) so'zlarini tanlang:",
      template: 'Independent shops ___ act as informal meeting points, and their closure ___ weaken community cohesion.',
      choices: ['often', 'may', 'always', 'never'],
      answers: [['often', 'frequently', 'tend to'], ['may', 'can', 'could']],
    },
    starters: ['E-commerce has steadily ...', 'Two economic forces ...', 'While ..., the hollowing out ...', 'In conclusion, ...'],
    minWords: 250,
    maxWords: 550,
    targetWords: 270,
    minSentences: 12,
    hasTimer: true,
    requiredAnyOf: [['in conclusion', 'to conclude']],
  },
  {
    id: 't2-learning-languages',
    stage: 'C2',
    kind: 'task2',
    title: 'Learning a foreign language',
    titleUz: 'Xorijiy til o‘rganish va tarjima dasturlari (Mock)',
    prompt:
      'Some people think that, because translation software is improving quickly, learning a foreign language will soon be unnecessary. To what extent do you agree or disagree? Write at least 250 words.',
    tipUz: "Qanchalik rozi ekaningizni aniq ayting (to'liq, qisman, umuman). Har bir paragraf bitta asosiy fikr va aniq dalil.",
    explanationUz: "C2 darajasida nuansli pozitsiya ('While real-time translation suffices for transactional exchanges, it cannot replace...') yuqori Task Response beradi.",
    modelAnswer: {
      text: 'Rapid advances in real-time translation tools have led some to argue that studying foreign languages will soon become obsolete. While software can certainly handle routine transactions, I strongly disagree that human language learning will lose its value.\n\nAdmittedly, automated translation already removes friction in basic travel, signage, and factual queries. A tourist or logistics coordinator can now convey simple instructions instantly without months of study.\n\nHowever, meaningful communication relies on cultural nuance, humour, and trust—areas where algorithms remain limited. Negotiating a partnership, comforting a patient, or reading literature in its original voice requires shared cultural context rather than literal word replacement. Furthermore, learning a second language strengthens executive attention and empathy, cognitive benefits that no device can outsource.\n\nIn conclusion, although translation technology is a valuable aid for surface-level tasks, mastering another language remains irreplaceable for genuine human connection and deeper thought.',
      notesUz: [
        'Nuansli pozitsiya: texnologiya qayerda yetarli va qayerda ojiz ekani aniq ajratilgan.',
        'Kuchli akademik leksika: "obsolete", "transactional", "outsource", "irreplaceable".',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Nuansli akademik iborani to'ldiring:",
      template: 'While software can handle ___ transactions, meaningful communication relies on cultural ___.',
      choices: ['routine', 'nuance', 'easy', 'words'],
      answers: [['routine', 'basic', 'transactional'], ['nuance', 'context']],
    },
    starters: ['Rapid advances in ...', 'Admittedly, ...', 'However, meaningful communication ...', 'In conclusion, ...'],
    minWords: 250,
    maxWords: 550,
    targetWords: 270,
    minSentences: 12,
    hasTimer: true,
    requiredAnyOf: [['in conclusion', 'to conclude']],
  },
  {
    id: 'c2-hedging-report',
    stage: 'C2',
    kind: 'task2',
    title: 'Technology and attention spans',
    titleUz: 'Texnologiya va diqqat (Band 9 Mock)',
    prompt:
      'Digital media has made vast amounts of information instantly accessible, yet some educators warn that it is weakening deep reading and critical thinking. Evaluate this concern and state your own position. Write at least 270 words.',
    tipUz: "To'liq vaqtli sinov: 40 daqiqa ichida reja tuzing, hedging va aniq bog'lovchilardan foydalaning, oxirida 3 daqiqa tekshiring.",
    explanationUz: "Band 9 uslubi: murakkab g'oyalarni sodda va aniq tuzilma bilan ifodalash, sabab-oqibatni aniq ko'rsatish va ortiqcha sun'iy iboralardan ('nowadays, in this modern era') qochish.",
    modelAnswer: {
      text: 'Instant access to digital information has transformed how students gather knowledge, yet many educators caution that constant skimming erodes deep reading. I largely share this concern, though the outcome depends heavily on how digital tools are structured and taught.\n\nThe core issue lies in habit formation rather than information volume. Hyperlinked feeds reward rapid switching between fragments, which can condition readers to expect immediate novelty. When students subsequently face dense academic texts or complex arguments, they may struggle to sustain the patience required for careful evaluation.\n\nNevertheless, digital media does not inevitably undermine critical thinking. Interactive databases, annotated primary sources, and collaborative writing platforms can deepen analysis when guided by deliberate instruction. The decisive factor is whether schools actively teach slow reading alongside digital literacy.\n\nIn conclusion, while habitual skimming poses a genuine risk to sustained concentration, balanced pedagogy can preserve deep thought within a digital environment.',
      notesUz: [
        'Sun’iy kirish klişelaridan qochilgan; birinchi gapdayoq aniq tezis bor.',
        'Muvozanatli baholash va aniq hedging ("largely share", "can condition", "does not inevitably").',
      ],
    },
    guided: {
      type: 'gap-fill',
      instructionUz: "Band 9 aniqlik va hedging iboralarini tanlang:",
      template: 'Digital media does not ___ undermine critical thinking; rather, habitual skimming ___ weaken sustained concentration.',
      choices: ['inevitably', 'may', 'always', 'never'],
      answers: [['inevitably', 'necessarily', 'automatically'], ['may', 'can']],
    },
    starters: ['Instant access to ...', 'The core issue lies in ...', 'Nevertheless, ...', 'In conclusion, ...'],
    minWords: 270,
    maxWords: 550,
    targetWords: 280,
    minSentences: 12,
    hasTimer: true,
    requiredAnyOf: [['in conclusion', 'to conclude']],
  },
];

export function writingTask(id: string): WritingTask | undefined {
  return WRITING_TASKS.find(t => t.id === id);
}

export function tasksForStage(stage: WritingStage): WritingTask[] {
  return WRITING_TASKS.filter(t => t.stage === stage);
}
