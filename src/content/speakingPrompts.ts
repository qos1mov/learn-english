import type {SpeakingPart} from '../lib/speaking';

/**
 * Curated practice prompts for IELTS Speaking Parts 1, 2 and 3.
 * Written for this app; not official IELTS material.
 */
export interface SpeakingPrompt {
  id: string;
  part: SpeakingPart;
  topic: string;
  question: string;
  /** Part 2 cue card bullet points. */
  cueBullets?: string[];
  band9Phrases: string[];
  tipUz: string;
}

export const SPEAKING_PROMPTS: SpeakingPrompt[] = [
  // Part 1: Everyday Q&A
  {
    id: 'p1-hometown',
    part: 'part1',
    topic: 'Hometown & Neighbourhood',
    question: 'What do you like most about the town or city where you live, and has it changed much in recent years?',
    band9Phrases: [
      'What really stands out to me is...',
      'Over the past decade, it has undergone a noticeable transformation.',
      'It strikes a great balance between...',
    ],
    tipUz: "Qisqa javob bermang: avval nimani yoqtirishingizni ayting, keyin bir misol bilan o'zgarishni tushuntiring.",
  },
  {
    id: 'p1-work-study',
    part: 'part1',
    topic: 'Work or Studies',
    question: 'Do you prefer studying or working alone, or with other people? Why?',
    band9Phrases: [
      'It largely depends on the task at hand.',
      'When it comes to deep focus, I thrive on...',
      'On the flip side, bouncing ideas off others...',
    ],
    tipUz: "Ikkala tomonni ham ayting: yolg'iz ishlash qachon qulay va jamoa bilan qachon foydali ekanini solishtiring.",
  },
  {
    id: 'p1-morning',
    part: 'part1',
    topic: 'Daily Routine',
    question: 'What does a typical morning look like for you, and is there anything you would like to change about it?',
    band9Phrases: [
      'More often than not, my mornings kick off with...',
      'I try to ease into the day by...',
      'If I could tweak one habit, it would be...',
    ],
    tipUz: "Oddiy harakatlarni ketma-ket ayting va oxirida o'zgartirmoqchi bo'lgan bir narsani qo'shing.",
  },
  {
    id: 'p1-tech',
    part: 'part1',
    topic: 'Everyday Technology',
    question: 'Which app or digital tool do you rely on most in your daily life, and why is it helpful?',
    band9Phrases: [
      'I could scarcely get through the day without...',
      'It streamlines everything from... to...',
      'What makes it indispensable is...',
    ],
    tipUz: "Ilova nomini aytib, u kundalik ishingizni qanday osonlashtirishini 2–3 gapda tushuntiring.",
  },

  // Part 2: Cue Cards (1 min prep + 2 min speaking)
  {
    id: 'p2-journey',
    part: 'part2',
    topic: 'A memorable journey',
    question: 'Describe a memorable journey you made.',
    cueBullets: [
      'Where you went and how you travelled',
      'Who you were with',
      'What happened during the journey',
      'Why this journey was so memorable for you',
    ],
    band9Phrases: [
      'The trip that immediately springs to mind is...',
      'Looking back, what made it truly unforgettable was...',
      'Despite a few unexpected hiccups along the way...',
    ],
    tipUz: "1 daqiqalik tayyorgarlikda har bir punktga 2-3 kalit so'z yozing. Hikoyani o'tgan zamonda ravon aytib bering.",
  },
  {
    id: 'p2-skill',
    part: 'part2',
    topic: 'A useful skill you learned',
    question: 'Describe a practical skill you learned that has been useful in your life.',
    cueBullets: [
      'What the skill is',
      'How and when you learned it',
      'What challenges you faced at the beginning',
      'How this skill helps you today',
    ],
    band9Phrases: [
      'A skill that has paid dividends in my daily life is...',
      'At first, the learning curve felt quite steep, but...',
      'With consistent practice, it gradually became second nature.',
    ],
    tipUz: "Avval qiyin bo'lganini, keyin qanday o'rganganingizni va hozir nima foyda berishini tartib bilan gapiring.",
  },
  {
    id: 'p2-person',
    part: 'part2',
    topic: 'Someone who inspired you',
    question: 'Describe a person who has had a positive influence on your life or studies.',
    cueBullets: [
      'Who this person is and how you know them',
      'What qualities you admire in them',
      'What they did that influenced you',
      'How your attitude or habits changed because of them',
    ],
    band9Phrases: [
      'Someone I genuinely look up to is...',
      'What sets them apart is their unwavering...',
      'Their encouragement gave me the confidence to...',
    ],
    tipUz: "Faqat sifat sanamang — u insonning bitta aniq harakati yoki maslahatini misol qilib keltiring.",
  },

  // Part 3: Abstract follow-up questions
  {
    id: 'p3-cities',
    part: 'part3',
    topic: 'Urbanisation & Society',
    question: 'Why do so many young people move to large cities today, and what problems can rapid city growth create?',
    band9Phrases: [
      'A primary driver behind this trend is...',
      'That said, rapid urbanisation often puts immense strain on...',
      'Unless infrastructure keeps pace, residents end up facing...',
    ],
    tipUz: "Part 3 da o'zingiz haqingizda emas, jamiyat haqida gapiring: sabab, natija va muammoni ko'rsating.",
  },
  {
    id: 'p3-ai-education',
    part: 'part3',
    topic: 'Technology in Education',
    question: 'How might artificial intelligence change the way students learn over the next ten years?',
    band9Phrases: [
      'In the foreseeable future, we are likely to see...',
      'While personalised tutoring tools can bridge gaps...',
      'Crucially, human teachers will remain irreplaceable for...',
    ],
    tipUz: "Fikringizni muvozanatli ayting: texnologiyaning foydasi bilan birga cheklovini ham qo'shing.",
  },
  {
    id: 'p3-work-life',
    part: 'part3',
    topic: 'Work-Life Balance',
    question: 'Do you think employers have a responsibility to protect their workers’ free time, or is it up to individuals?',
    band9Phrases: [
      'I would argue that the responsibility cuts both ways.',
      'From an organisational standpoint, setting clear boundaries...',
      'Ultimately, a sustainable culture benefits both...',
    ],
    tipUz: "Ikkala tomonni (kompaniya va xodim) ko'rib chiqing va oxirida aniq xulosa bering.",
  },
];
