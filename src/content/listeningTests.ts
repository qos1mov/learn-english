export type ListeningQuestionType = 'gap' | 'mcq' | 'matching';

export interface ListeningTranscriptLine {
  speaker: string;
  text: string;
  paraphraseNoteUz?: string;
}

export interface ListeningQuestion {
  id: string;
  type: ListeningQuestionType;
  prompt: string;
  options?: string[];
  wordLimit?: number;
  correctAnswer: string;
  acceptedAnswers?: string[];
  transcriptLineIndex: number;
  trapExplanationUz: string;
}

export interface ListeningSection {
  id: string;
  part: 1 | 2 | 3 | 4;
  title: string;
  contextUz: string;
  bandRange: string;
  transcript: ListeningTranscriptLine[];
  questions: ListeningQuestion[];
}

export const LISTENING_SECTIONS: ListeningSection[] = [
  {
    id: 'l1-library-membership',
    part: 1,
    title: 'City Central Library Registration',
    contextUz: 'Kundalik muloqot: Kutubxonaga a’zo bo‘lish va xizmatlar haqida suhbat',
    bandRange: 'Band 6.0–6.5',
    transcript: [
      {
        speaker: 'Librarian',
        text: 'Good morning, City Central Library. How can I help you today?',
      },
      {
        speaker: 'Applicant',
        text: 'Hi! I just moved to the neighbourhood and I’d like to apply for a library card.',
      },
      {
        speaker: 'Librarian',
        text: 'Certainly. Let me take a few details. Could you spell your surname for me, please?',
      },
      {
        speaker: 'Applicant',
        text: 'Yes, it’s Karimova. Actually, wait—my passport has the double-R spelling: K-A-R-I-M-O-V-A? No, sorry, just one R: K-A-R-I-M-O-V-A.',
      },
      {
        speaker: 'Librarian',
        text: 'Got it, single R. Now, what is your current street address? Is it near Oakwood Park?',
      },
      {
        speaker: 'Applicant',
        text: 'I stayed at 14 Oakwood Avenue last month, but my permanent flat is 28 Station Road.',
        paraphraseNoteUz: 'Eski manzil (14 Oakwood) chalg‘ituvchi; doimiy manzil — 28 Station Road.',
      },
      {
        speaker: 'Librarian',
        text: 'Thanks. For the standard membership, there’s no charge for residents. However, if you want access to the media archive and study pods, that’s fifteen pounds a year—actually, since you’re a full-time student, it drops to nine pounds.',
        paraphraseNoteUz: '15 funt oddiy narx, talaba chegirmasi bilan 9 funt.',
      },
      {
        speaker: 'Applicant',
        text: 'Nine pounds sounds great! Also, when does the quiet reading room close on Thursdays?',
      },
      {
        speaker: 'Librarian',
        text: 'Most weekdays we close at six, but on Thursdays we stay open late until eight-thirty.',
        paraphraseNoteUz: '"stay open late until 8:30" = payshanba kuni 20:30 gacha.',
      },
      {
        speaker: 'Applicant',
        text: 'Perfect. And do I need to bring a printed photo?',
      },
      {
        speaker: 'Librarian',
        text: 'No, we take your photo at the desk. Just bring a utility bill or a bank statement as proof of address.',
      },
    ],
    questions: [
      {
        id: 'l1-q1',
        type: 'gap',
        prompt: 'Applicant’s surname: ________',
        wordLimit: 1,
        correctAnswer: 'Karimova',
        transcriptLineIndex: 3,
        trapExplanationUz:
          'Spiker avval "double-R" deb ikkilanib, keyin darhol "No, sorry, just one R" deb tuzatdi. IELTS Listening Part 1 da bu eng mashhur o‘z-o‘zini tuzatish (self-correction) tuzog‘i.',
      },
      {
        id: 'l1-q2',
        type: 'gap',
        prompt: 'Current permanent address: ________ Station Road',
        wordLimit: 1,
        correctAnswer: '28',
        acceptedAnswers: ['twenty-eight', 'twenty eight'],
        transcriptLineIndex: 5,
        trapExplanationUz:
          '14 Oakwood Avenue — o‘tgan oydagi vaqtinchalik manzil ("last month"). Hozirgi doimiy manzil esa 28 Station Road.',
      },
      {
        id: 'l1-q3',
        type: 'mcq',
        prompt: 'How much will the applicant pay per year for media archive access?',
        options: ['A. £15', 'B. £9', 'C. £0'],
        correctAnswer: 'B. £9',
        transcriptLineIndex: 6,
        trapExplanationUz:
          'Kutubxonachi avval £15 narxni aytadi, lekin "since you’re a full-time student, it drops to nine pounds" deb haqiqiy to‘lovni £9 ga tushiradi.',
      },
      {
        id: 'l1-q4',
        type: 'gap',
        prompt: 'Thursday closing time: ________ p.m.',
        wordLimit: 2,
        correctAnswer: '8:30',
        acceptedAnswers: ['8.30', 'eight-thirty', 'eight thirty'],
        transcriptLineIndex: 8,
        trapExplanationUz:
          '6:00 (six) ko‘pchilik ish kunlari uchun ("Most weekdays"). Savolda esa aynan Payshanba ("Thursdays") so‘ralgan — 8:30.',
      },
      {
        id: 'l1-q5',
        type: 'mcq',
        prompt: 'What must the applicant bring to complete registration?',
        options: [
          'A. A printed passport photograph',
          'B. A university timetable',
          'C. A bank statement or utility bill',
        ],
        correctAnswer: 'C. A bank statement or utility bill',
        transcriptLineIndex: 10,
        trapExplanationUz:
          'A variant ("printed photo") tuzoq: kutubxonachi "No, we take your photo at the desk" deb rad etadi va manzil tasdig‘i uchun bank ko‘chirmasi yoki kommunal to‘lov qog‘ozini so‘raydi.',
      },
    ],
  },
  {
    id: 'l2-botanical-tour',
    part: 2,
    title: 'Welcome to the Riverside Botanical Gardens',
    contextUz: 'Ommaviy monolog: Bog‘ bo‘ylab ekskursiya va yo‘riqnoma',
    bandRange: 'Band 6.5–7.5',
    transcript: [
      {
        speaker: 'Guide',
        text: 'Welcome everyone to the Riverside Botanical Gardens. Before we set off, let me outline a few updates to today’s route.',
      },
      {
        speaker: 'Guide',
        text: 'Normally our tour begins inside the Glasshouse Pavilion, which houses tropical orchids. Unfortunately, the heating pipes are being repaired this morning, so we’ll start at the Herb Terrace instead.',
        paraphraseNoteUz: 'Glasshouse yopiq (ta’mirlash); marshrut Herb Terrace dan boshlanadi.',
      },
      {
        speaker: 'Guide',
        text: 'Around eleven o’clock, we’ll walk past the Japanese Pond. Please keep to the gravel path there—the wooden bridge looks tempting for photos, but it’s slippery after last night’s rain.',
      },
      {
        speaker: 'Guide',
        text: 'For lunch, the Lakeside Café is open from noon. They used to serve hot meals only on weekends, yet from this month they offer warm soup and sandwiches every day.',
      },
      {
        speaker: 'Guide',
        text: 'In the afternoon, we have three optional workshops. The Seed-Saving Talk is in the Oak Barn, Botanical Sketching takes place by the Rose Pergola, and Soil Composting is held behind the Visitor Centre.',
        paraphraseNoteUz: 'Har bir seminar joyi alohida aytilmoqda (matching savollar uchun).',
      },
      {
        speaker: 'Guide',
        text: 'One final reminder: if you’d like to buy plants, the Nursery Shop gives a ten percent discount to visitors holding a tour wristband, provided you spend over twenty pounds.',
      },
    ],
    questions: [
      {
        id: 'l2-q1',
        type: 'mcq',
        prompt: 'Where will today’s tour begin?',
        options: [
          'A. The Glasshouse Pavilion',
          'B. The Herb Terrace',
          'C. The Japanese Pond',
        ],
        correctAnswer: 'B. The Herb Terrace',
        transcriptLineIndex: 1,
        trapExplanationUz:
          'Tuzoq: "Normally our tour begins inside the Glasshouse Pavilion" deyiladi, lekin "Unfortunately... repaired this morning, so we’ll start at the Herb Terrace instead" bilan bekor qilinadi.',
      },
      {
        id: 'l2-q2',
        type: 'gap',
        prompt: 'Visitors are asked to stay on the ________ path near the Japanese Pond.',
        wordLimit: 1,
        correctAnswer: 'gravel',
        transcriptLineIndex: 2,
        trapExplanationUz:
          '"keep to" = "stay on". Yog‘och ko‘prik ("wooden bridge") sirpanchiq bo‘lgani uchun aynan "gravel" (shag‘al) yo‘lakda yurish so‘ralgan.',
      },
      {
        id: 'l2-q3',
        type: 'mcq',
        prompt: 'What has recently changed at the Lakeside Café?',
        options: [
          'A. It now opens earlier than noon.',
          'B. It serves warm food seven days a week.',
          'C. It only accepts cash payments.',
        ],
        correctAnswer: 'B. It serves warm food seven days a week.',
        transcriptLineIndex: 3,
        trapExplanationUz:
          'Avval faqat dam olish kunlari ("used to... only on weekends") issiq ovqat berilgan, endi esa "every day" (haftaning har kuni).',
      },
      {
        id: 'l2-q4',
        type: 'matching',
        prompt: 'Where is the Botanical Sketching workshop held?',
        options: ['A. Oak Barn', 'B. Rose Pergola', 'C. Visitor Centre'],
        correctAnswer: 'B. Rose Pergola',
        transcriptLineIndex: 4,
        trapExplanationUz:
          'Matching savolida uchta seminar ketma-ket aytiladi: Seed-Saving -> Oak Barn; Botanical Sketching -> Rose Pergola; Soil Composting -> Visitor Centre.',
      },
      {
        id: 'l2-q5',
        type: 'gap',
        prompt: 'To receive a 10% discount at the Nursery Shop, visitors must spend more than £________.',
        wordLimit: 1,
        correctAnswer: '20',
        acceptedAnswers: ['twenty'],
        transcriptLineIndex: 5,
        trapExplanationUz:
          '10% chegirma sharti — "provided you spend over twenty pounds". Savolda "10%" allaqachon yozilgan, shuning uchun 10 ni emas, 20 ni yozish kerak.',
      },
    ],
  },
  {
    id: 'l3-research-project',
    part: 3,
    title: 'Marine Plastic Microfibres Research',
    contextUz: 'Akademik muhokama: Ikki talabaning laboratoriya loyihasi haqidagi suhbati',
    bandRange: 'Band 7.5–8.5',
    transcript: [
      {
        speaker: 'Maya',
        text: 'Liam, have you finished sorting the seawater samples from the estuary?',
      },
      {
        speaker: 'Liam',
        text: 'Nearly. Honestly, I expected fishing nets to be the biggest source of microplastics, just like our textbook suggested. Yet under the microscope, almost seventy percent of the fragments were synthetic clothing fibres.',
        paraphraseNoteUz: '"expected fishing nets" — eski taxmin; haqiqiy natija — kiyim tolalari.',
      },
      {
        speaker: 'Maya',
        text: 'That matches the Brighton study. Still, I’m worried about our sample size. Twelve bottles from two tides won’t convince Dr Patel unless we add a control site upstream.',
      },
      {
        speaker: 'Liam',
        text: 'You’re right. I’ll collect four upstream samples tomorrow morning. What about the filtration method? Should we switch to glass-fibre filters?',
      },
      {
        speaker: 'Maya',
        text: 'They’re accurate, yes, though they tear easily when wet. Let’s stick with nylon mesh—it’s slower, but we won’t lose any samples.',
        paraphraseNoteUz: 'Ikkala talaba glass-fibre ni rad etib, nylon mesh ga kelishadi.',
      },
      {
        speaker: 'Liam',
        text: 'Fair enough. For Friday’s presentation, I’ll draft the methodology slides if you handle the data charts.',
      },
      {
        speaker: 'Maya',
        text: 'Deal—actually, I’m terrible with colour palettes on charts, so how about I write the methodology and you build the graphs?',
      },
      {
        speaker: 'Liam',
        text: 'Sounds better—I enjoy making graphs anyway.',
      },
    ],
    questions: [
      {
        id: 'l3-q1',
        type: 'mcq',
        prompt: 'What surprised Liam about the estuary samples?',
        options: [
          'A. Most fragments came from discarded fishing nets.',
          'B. Clothing fibres made up the majority of microplastics.',
          'C. The water contained almost no synthetic material.',
        ],
        correctAnswer: 'B. Clothing fibres made up the majority of microplastics.',
        transcriptLineIndex: 1,
        trapExplanationUz:
          'A variant tuzoq: Liam "expected fishing nets... just like our textbook" deydi, lekin haqiqatda 70% ga yaqini "synthetic clothing fibres" chiqqan.',
      },
      {
        id: 'l3-q2',
        type: 'gap',
        prompt: 'Maya suggests adding an upstream ________ site to strengthen the study.',
        wordLimit: 1,
        correctAnswer: 'control',
        transcriptLineIndex: 2,
        trapExplanationUz:
          'Maya Dr Patelni ishontirish uchun "add a control site upstream" deb taklif qiladi.',
      },
      {
        id: 'l3-q3',
        type: 'mcq',
        prompt: 'Why do the students decide NOT to use glass-fibre filters?',
        options: [
          'A. They are too expensive for the department budget.',
          'B. They rip easily once they get wet.',
          'C. They filter water too slowly.',
        ],
        correctAnswer: 'B. They rip easily once they get wet.',
        transcriptLineIndex: 4,
        trapExplanationUz:
          '"tear easily when wet" = "rip easily once they get wet". C variant ("too slowly") esa aksincha, nylon mesh haqida aytilgan.',
      },
      {
        id: 'l3-q4',
        type: 'matching',
        prompt: 'Who will prepare the data graphs for Friday’s presentation?',
        options: ['A. Maya', 'B. Liam', 'C. Dr Patel'],
        correctAnswer: 'B. Liam',
        transcriptLineIndex: 6,
        trapExplanationUz:
          'Part 3 da rollar suhbat davomida almashadi! Avval Maya grafik chizmoqchi edi, lekin 6-qatorda rad etib, grafiklarni Liamga beradi ("you build the graphs").',
      },
      {
        id: 'l3-q5',
        type: 'gap',
        prompt: 'Liam plans to gather ________ additional upstream samples tomorrow.',
        wordLimit: 1,
        correctAnswer: 'four',
        acceptedAnswers: ['4'],
        transcriptLineIndex: 3,
        trapExplanationUz:
          'Oldingi qatorda "Twelve bottles" bor edi (chalg‘ituvchi raqam), lekin ertaga yig‘iladigan qo‘shimcha namunalar soni — "four".',
      },
    ],
  },
  {
    id: 'l4-bioluminescence',
    part: 4,
    title: 'Bioluminescence in Deep-Sea Ecosystems',
    contextUz: 'Universitet ma’ruzasi: Chuqur okean organizmlarining yorug‘lik chiqarishi',
    bandRange: 'Band 8.0–9.0',
    transcript: [
      {
        speaker: 'Lecturer',
        text: 'Today we examine bioluminescence—the production of light by living organisms—in the ocean’s mesopelagic zone, between two hundred and one thousand metres deep.',
      },
      {
        speaker: 'Lecturer',
        text: 'At this depth, sunlight fades almost completely, yet over seventy-five percent of resident species generate their own light through a chemical reaction between a molecule called luciferin and an enzyme known as luciferase.',
        paraphraseNoteUz: 'Kimyoviy reaksiya: luciferin + luciferase fermenti.',
      },
      {
        speaker: 'Lecturer',
        text: 'Why invest scarce metabolic energy in glowing? The most widespread function is actually camouflage rather than hunting. Hatchetfish, for example, emit a faint blue glow from their undersides that matches the dim light filtering down from above—a strategy termed counter-illumination.',
        paraphraseNoteUz: '"camouflage rather than hunting" — asosiy vazifa ov qilish emas, yashirinish.',
      },
      {
        speaker: 'Lecturer',
        text: 'Other species use light defensively. When threatened, certain deep-sea squid release a luminous cloud of mucus to confuse predators, allowing the squid to slip away in the darkness.',
      },
      {
        speaker: 'Lecturer',
        text: 'A remarkable exception is the loosejaw dragonfish. While nearly all marine creatures only detect blue-green wavelengths, the dragonfish emits and sees far-red light, giving it a private spotlight to spot prey that remain completely blind to the beam.',
        paraphraseNoteUz: 'Dragonfish qizil nur chiqaradi; boshqa baliqlar bu nurni ko‘ra olmaydi.',
      },
      {
        speaker: 'Lecturer',
        text: 'In biotechnology, researchers have adapted bioluminescent proteins as non-invasive markers to track tumour growth and bacterial infections inside living tissue without surgical biopsies.',
      },
    ],
    questions: [
      {
        id: 'l4-q1',
        type: 'gap',
        prompt: 'Bioluminescence occurs when luciferin reacts with an enzyme called ________.',
        wordLimit: 1,
        correctAnswer: 'luciferase',
        transcriptLineIndex: 1,
        trapExplanationUz:
          'Savolda "luciferin" allaqachon berilgan, shuning uchun ferment nomini — "luciferase" ni yozish kerak. Imloga e’tibor bering.',
      },
      {
        id: 'l4-q2',
        type: 'mcq',
        prompt: 'According to the lecturer, what is the most common purpose of deep-sea bioluminescence?',
        options: [
          'A. Attracting mates over long distances',
          'B. Blending in with light from above to hide',
          'C. Lighting up the ocean floor to hunt',
        ],
        correctAnswer: 'B. Blending in with light from above to hide',
        transcriptLineIndex: 2,
        trapExplanationUz:
          '"actually camouflage rather than hunting" — ma’ruzachi ov qilishni (C) rad etib, niqoblanishni ("camouflage" = blending in to hide) asosiy sabab sifatida ko‘rsatadi.',
      },
      {
        id: 'l4-q3',
        type: 'gap',
        prompt: 'Some deep-sea squid escape predators by releasing a glowing cloud of ________.',
        wordLimit: 1,
        correctAnswer: 'mucus',
        transcriptLineIndex: 3,
        trapExplanationUz:
          '"luminous cloud of" iborasidan keyingi so‘z — "mucus". "luminous" so‘zi savolda "glowing" deb parafraz qilingan.',
      },
      {
        id: 'l4-q4',
        type: 'mcq',
        prompt: 'Why does the loosejaw dragonfish’s red light give it a hunting advantage?',
        options: [
          'A. Red light travels further underwater than blue light.',
          'B. Its prey cannot perceive far-red wavelengths.',
          'C. The red glow paralyses smaller fish.',
        ],
        correctAnswer: 'B. Its prey cannot perceive far-red wavelengths.',
        transcriptLineIndex: 4,
        trapExplanationUz:
          '"prey that remain completely blind to the beam" = "cannot perceive far-red wavelengths".',
      },
      {
        id: 'l4-q5',
        type: 'gap',
        prompt: 'In medicine, bioluminescent proteins help scientists monitor ________ growth without surgery.',
        wordLimit: 1,
        correctAnswer: 'tumour',
        acceptedAnswers: ['tumor'],
        transcriptLineIndex: 5,
        trapExplanationUz:
          '"track tumour growth" = "monitor tumour growth". Britaniya (tumour) va Amerika (tumor) imlosi ham to‘g‘ri qabul qilinadi.',
      },
    ],
  },
];
