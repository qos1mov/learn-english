import type {WritingKind} from '../lib/writing';

/**
 * Original practice prompts written for this app in the style of IELTS Academic
 * Writing. They are not official IELTS material, and the figures in Task 1 are
 * invented for practice (each table says so).
 */
export interface WritingTask {
  id: string;
  kind: WritingKind;
  title: string;
  prompt: string;
  /** Task 1 only: the data to describe, shown as an accessible table. */
  table?: {caption: string; columns: string[]; rows: (string | number)[][]};
  /** A short hint in Uzbek for planning. */
  tipUz: string;
}

export const WRITING_TASKS: WritingTask[] = [
  {
    id: 't1-commute',
    kind: 'task1',
    title: 'How people travel to work',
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
  },
  {
    id: 't1-water',
    kind: 'task1',
    title: 'Household water use',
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
  },
  {
    id: 't1-library',
    kind: 'task1',
    title: 'Library visits by age group',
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
  },
  {
    id: 't1-energy',
    kind: 'task1',
    title: 'Sources of electricity',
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
  },
  {
    id: 't2-remote-work',
    kind: 'task2',
    title: 'Working from home',
    prompt:
      'More and more employees now work from home for part of the week. Do the advantages of this trend outweigh the disadvantages? Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.',
    tipUz: "Savolga aniq javob bering (afzalliklar ko'proqmi yoki yo'q) va bu fikrni kirish va xulosada takrorlang.",
  },
  {
    id: 't2-university-free',
    kind: 'task2',
    title: 'Free university education',
    prompt:
      'Some people believe that university education should be free for every student, while others think students should pay at least part of the cost. Discuss both views and give your own opinion. Write at least 250 words.',
    tipUz: "Ikkala fikrni alohida paragraflarda yoriting, o'z fikringizni esa kirishda aniq ayting.",
  },
  {
    id: 't2-city-traffic',
    kind: 'task2',
    title: 'Traffic in large cities',
    prompt:
      'Traffic congestion is a growing problem in many large cities. What are the main causes of this problem, and what measures could governments take to solve it? Write at least 250 words.',
    tipUz: "Bir paragrafda sabablar, ikkinchisida yechimlar. Har bir yechimni bitta sabab bilan bog'lang.",
  },
  {
    id: 't2-children-phones',
    kind: 'task2',
    title: 'Children and smartphones',
    prompt:
      'Many children now own a smartphone before the age of ten. Is this a positive or a negative development? Write at least 250 words.',
    tipUz: "Pozitsiyangizni tanlang va uni ikki-uch aniq misol bilan asoslang. Umumiy gaplardan qoching.",
  },
  {
    id: 't2-local-shops',
    kind: 'task2',
    title: 'Online shopping and local shops',
    prompt:
      'Online shopping is replacing many small local shops. Why is this happening, and is it a good or a bad thing for local communities? Write at least 250 words.',
    tipUz: "Savolning ikkala qismiga ham javob bering: sabablar va bu yaxshimi yoki yomonmi.",
  },
  {
    id: 't2-learning-languages',
    kind: 'task2',
    title: 'Learning a foreign language',
    prompt:
      'Some people think that, because translation software is improving quickly, learning a foreign language will soon be unnecessary. To what extent do you agree or disagree? Write at least 250 words.',
    tipUz: "Qanchalik rozi ekaningizni aniq ayting (to'liq, qisman, umuman). Har bir paragraf bitta asosiy fikr.",
  },
];

export function writingTask(id: string): WritingTask | undefined {
  return WRITING_TASKS.find(t => t.id === id);
}
