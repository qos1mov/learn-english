export type ReadingParagraphId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type ReadingQuestionType = 'tfng' | 'mcq' | 'heading' | 'gap';

export interface ReadingVocabItem {
  word: string;
  ipa: string;
  meaningUz: string;
}

export interface ReadingParagraph {
  id: ReadingParagraphId;
  text: string;
}

export interface ReadingQuestion {
  id: string;
  type: ReadingQuestionType;
  prompt: string;
  options?: string[];
  wordLimit?: number;
  correctAnswer: string;
  acceptedAnswers?: string[];
  evidenceParagraphId: ReadingParagraphId;
  evidenceQuote: string;
  trapExplanationUz: string;
}

export interface ReadingPassage {
  id: string;
  number: 1 | 2 | 3;
  bandRange: string;
  title: string;
  subtitle: string;
  topicUz: string;
  recommendedMinutes: number;
  paragraphs: ReadingParagraph[];
  vocabulary: ReadingVocabItem[];
  questions: ReadingQuestion[];
}

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: 'p1-urban-trees',
    number: 1,
    bandRange: 'Band 6.0–7.0',
    title: 'Urban Forests and the Cooling City',
    subtitle: 'How street trees, pocket parks, and shaded corridors lower summer temperatures in dense cities.',
    topicUz: 'Shahar daraxtlari va issiqni kamaytirish',
    recommendedMinutes: 20,
    paragraphs: [
      {
        id: 'A',
        text: 'As cities expand, dark asphalt roads and concrete roofs absorb solar radiation throughout the day and release it slowly after sunset. This phenomenon, known as the urban heat island effect, can leave city centres up to five degrees Celsius warmer than surrounding rural farmland at night. Municipal planners have traditionally relied on mechanical air conditioning to cope with summer peaks, yet heavy electricity demand often strains power grids during heatwaves.',
      },
      {
        id: 'B',
        text: 'A growing number of municipalities are turning to urban forestry as a low-energy alternative. Trees cool neighbourhoods in two distinct ways: first, their canopies intercept direct sunlight before it reaches pavements; second, leaves release water vapour through a process called transpiration, which draws heat out of the surrounding air. Field measurements in Melbourne showed that tree-lined streets remained nearly four degrees cooler at midday than nearby treeless avenues.',
      },
      {
        id: 'C',
        text: 'However, planting a single row of saplings does not automatically solve heat stress. Street trees often struggle in compacted soil with limited root space and irregular rainfall. In Madrid, city engineers found that almost thirty percent of newly planted roadside trees failed to survive their first three summers unless connected to underground stormwater channels that directed rainwater straight to the roots.',
      },
      {
        id: 'D',
        text: 'Equally important is where canopy cover is located. Satellite mapping across twelve European cities revealed that wealthier districts consistently enjoyed more mature parkland than industrial or low-income neighbourhoods. Because older residents and outdoor workers are particularly vulnerable to heat exhaustion, urban planners now argue that tree-planting budgets should prioritise heat-stressed districts rather than cosmetic boulevard projects.',
      },
      {
        id: 'E',
        text: 'Critics sometimes worry that dense street foliage raises maintenance costs through fallen leaves and root damage to pavements. While pruning and root barriers do require annual funding, economic audits in Singapore and Toronto concluded that savings from reduced air-conditioning use, cleaner air, and slower road-surface cracking outweighed maintenance expenses by more than two to one.',
      },
    ],
    vocabulary: [
      {word: 'phenomenon', ipa: '/fəˈnɒmɪnən/', meaningUz: 'hodisa, tabiiy jarayon'},
      {word: 'transpiration', ipa: '/ˌtrænspəˈreɪʃən/', meaningUz: 'barglar orqali suv bug‘lanishi'},
      {word: 'compacted', ipa: '/kəmˈpæktɪd/', meaningUz: 'zichlashib qolgan (tuproq)'},
      {word: 'vulnerable', ipa: '/ˈvʌlnərəbəl/', meaningUz: 'zaif, tez ta’sirlanadigan'},
      {word: 'outweighed', ipa: '/ˌaʊtˈweɪd/', meaningUz: 'ustun keldi, ko‘proq foyda berdi'},
    ],
    questions: [
      {
        id: 'p1-q1',
        type: 'tfng',
        prompt: 'City centres can be as much as five degrees Celsius hotter than nearby countryside during the night.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correctAnswer: 'TRUE',
        evidenceParagraphId: 'A',
        evidenceQuote: 'can leave city centres up to five degrees Celsius warmer than surrounding rural farmland at night.',
        trapExplanationUz:
          'To‘g‘ri javob TRUE: A paragrafda shahar markazlari tunda atrofdagi qishloq joylaridan 5°C gacha issiqroq bo‘lishi aniq yozilgan ("rural farmland" = countryside).',
      },
      {
        id: 'p1-q2',
        type: 'tfng',
        prompt: 'Melbourne spent more money on street trees than any other Australian city.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correctAnswer: 'NOT GIVEN',
        evidenceParagraphId: 'B',
        evidenceQuote: 'Field measurements in Melbourne showed that tree-lined streets remained nearly four degrees cooler at midday',
        trapExplanationUz:
          'Diqqat tuzoq! B paragrafda Melburn tilga olingan, lekin boshqa Avstraliya shaharlaridan ko‘proq pul sarflagani haqida umuman ma’lumot yo‘q. Shuning uchun FALSE emas, NOT GIVEN.',
      },
      {
        id: 'p1-q3',
        type: 'tfng',
        prompt: 'All newly planted roadside trees in Madrid survived without underground water systems.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correctAnswer: 'FALSE',
        evidenceParagraphId: 'C',
        evidenceQuote: 'almost thirty percent of newly planted roadside trees failed to survive their first three summers unless connected to underground stormwater channels',
        trapExplanationUz:
          'Savoldagi "All ... survived" so‘zi matnga zid: C paragrafda deyarli 30% daraxt yerosti suv tizimisiz qurib qolgani aytilgan. Matnga teskari bo‘lgani uchun FALSE.',
      },
      {
        id: 'p1-q4',
        type: 'gap',
        prompt: 'Trees cool the air partly because their leaves release water vapour through a process called ________.',
        wordLimit: 1,
        correctAnswer: 'transpiration',
        evidenceParagraphId: 'B',
        evidenceQuote: 'leaves release water vapour through a process called transpiration',
        trapExplanationUz:
          '1 so‘z limiti bor. "process called" iborasidan keyingi atama — "transpiration". Imroni to‘g‘ri yozish shart.',
      },
      {
        id: 'p1-q5',
        type: 'heading',
        prompt: 'Choose the best heading for Paragraph D:',
        options: [
          'i. Targeting tree planting where it is needed most',
          'ii. Why concrete roads crack in winter',
          'iii. How Melbourne measured midday temperatures',
          'iv. The cost of removing fallen leaves',
        ],
        correctAnswer: 'i. Targeting tree planting where it is needed most',
        evidenceParagraphId: 'D',
        evidenceQuote: 'urban planners now argue that tree-planting budgets should prioritise heat-stressed districts rather than cosmetic boulevard projects.',
        trapExplanationUz:
          'D paragrafning asosiy g‘oyasi — daraxtlarni chiroyli ko‘chalarga emas, issiqdan ko‘proq aziyat chekadigan tumanlarga ekish kerakligi. Qolgan sarlavhalar boshqa paragraflarga tegishli.',
      },
      {
        id: 'p1-q6',
        type: 'mcq',
        prompt: 'What did economic audits in Singapore and Toronto find about urban trees?',
        options: [
          'A. Leaf collection made street trees too expensive.',
          'B. Financial benefits were more than double the upkeep costs.',
          'C. Root barriers failed to protect nearby pavements.',
          'D. Air-conditioning use increased in shaded neighbourhoods.',
        ],
        correctAnswer: 'B. Financial benefits were more than double the upkeep costs.',
        evidenceParagraphId: 'E',
        evidenceQuote: 'outweighed maintenance expenses by more than two to one.',
        trapExplanationUz:
          '"more than two to one" iborasi "more than double" (ikki barobardan ko‘p) degan ma’noni beradi. A va D matnga zid, C esa umuman aytilmagan.',
      },
      {
        id: 'p1-q7',
        type: 'gap',
        prompt: 'In Madrid, engineers used underground ________ to deliver rainwater directly to tree roots.',
        wordLimit: 2,
        correctAnswer: 'stormwater channels',
        evidenceParagraphId: 'C',
        evidenceQuote: 'connected to underground stormwater channels that directed rainwater straight to the roots.',
        trapExplanationUz:
          '2 so‘zgacha ruxsat berilgan. "underground" so‘zidan keyin matnda "stormwater channels" keladi.',
      },
    ],
  },
  {
    id: 'p2-memory-sleep',
    number: 2,
    bandRange: 'Band 7.0–8.0',
    title: 'The Architecture of Sleep and Memory Consolidation',
    subtitle: 'Why the sleeping brain replays daytime experiences and prunes weak neural connections.',
    topicUz: 'Uyqu bosqichlari va xotirani mustahkamlash',
    recommendedMinutes: 20,
    paragraphs: [
      {
        id: 'A',
        text: 'For much of the twentieth century, sleep was regarded as a passive shutdown during which the brain simply rested from waking effort. Modern electroencephalography has overturned that view, showing that the sleeping brain cycles through tightly structured stages every ninety minutes. Far from being idle, neural circuits during sleep actively sort, stabilise, and integrate fragile memories formed during the day.',
      },
      {
        id: 'B',
        text: 'Two stages play complementary roles in this nocturnal editing process. Deep slow-wave sleep, which dominates the first half of the night, is characterised by synchronised electrical oscillations originating in the cortex. During these slow waves, the hippocampus—a temporary storage hub—repeatedly replays recent factual events, transferring them to long-term cortical networks where they become resistant to interference.',
      },
      {
        id: 'C',
        text: 'Later in the night, rapid eye movement (REM) sleep becomes longer and more intense. Neuroimaging studies indicate that REM sleep strips away excessive emotional charge from stressful memories while linking newly stored facts to older, seemingly unrelated knowledge. In one laboratory trial, volunteers who achieved sustained REM sleep solved creative word-association puzzles forty percent faster than peers woken before entering REM.',
      },
      {
        id: 'D',
        text: 'Sleep also prevents the brain from becoming saturated with irrelevant detail. According to the synaptic homeostasis hypothesis, waking experience strengthens thousands of neural connections indiscriminately, consuming energy and space. Slow-wave sleep selectively weakens trivial synapses while preserving the strongest pathways, effectively raising the signal-to-noise ratio before morning.',
      },
      {
        id: 'E',
        text: 'These findings carry practical implications for university students and shift workers. Pulling an all-nighter before an exam may allow extra hours of reading, yet it deprives the hippocampus of the slow-wave replay required to anchor new concepts. Even a brief afternoon nap containing slow-wave activity can restore learning capacity, though it cannot fully replace a complete nocturnal cycle.',
      },
    ],
    vocabulary: [
      {word: 'overturned', ipa: '/ˌəʊvəˈtɜːnd/', meaningUz: 'bekor qildi, eski qarashni o‘zgartirdi'},
      {word: 'complementary', ipa: '/ˌkɒmplɪˈmentəri/', meaningUz: 'bir-birini to‘ldiruvchi'},
      {word: 'interference', ipa: '/ˌɪntəˈfɪərəns/', meaningUz: 'aralashuv, xalaqit berish'},
      {word: 'indiscriminately', ipa: '/ˌɪndɪˈskrɪmɪnətli/', meaningUz: 'farqiga bormasdan, hammasini birdek'},
      {word: 'anchor', ipa: '/ˈæŋkə/', meaningUz: 'mustahkamlash, o‘rnashib qoldirish'},
    ],
    questions: [
      {
        id: 'p2-q1',
        type: 'tfng',
        prompt: 'Scientists in the twentieth century always knew that the brain actively processes memories during sleep.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correctAnswer: 'FALSE',
        evidenceParagraphId: 'A',
        evidenceQuote: 'For much of the twentieth century, sleep was regarded as a passive shutdown during which the brain simply rested from waking effort.',
        trapExplanationUz:
          'Savoldagi "always knew ... actively processes" iborasi matnga zid: XX asrning katta qismida uyqu passiv dam olish deb hisoblangan. Shuning uchun FALSE.',
      },
      {
        id: 'p2-q2',
        type: 'gap',
        prompt: 'During slow-wave sleep, the ________ replays recent factual events so they move to long-term networks.',
        wordLimit: 1,
        correctAnswer: 'hippocampus',
        evidenceParagraphId: 'B',
        evidenceQuote: 'the hippocampus—a temporary storage hub—repeatedly replays recent factual events',
        trapExplanationUz:
          '1 so‘z limiti. B paragrafda vaqtinchalik xotira markazi sifatida "hippocampus" ko‘rsatilgan.',
      },
      {
        id: 'p2-q3',
        type: 'mcq',
        prompt: 'What advantage did volunteers with sustained REM sleep show in the laboratory trial?',
        options: [
          'A. They remembered twice as many historical dates.',
          'B. They completed creative word-association tasks 40% more quickly.',
          'C. They experienced fewer emotional dreams.',
          'D. They required less slow-wave sleep the following night.',
        ],
        correctAnswer: 'B. They completed creative word-association tasks 40% more quickly.',
        evidenceParagraphId: 'C',
        evidenceQuote: 'solved creative word-association puzzles forty percent faster than peers woken before entering REM.',
        trapExplanationUz:
          '"forty percent faster" = "40% more quickly", "puzzles" = "tasks". Examiner raqam va sinonimlar bilan tekshiradi.',
      },
      {
        id: 'p2-q4',
        type: 'heading',
        prompt: 'Choose the best heading for Paragraph D:',
        options: [
          'i. Clearing away unnecessary neural clutter',
          'ii. Why university exams cause sleep deprivation',
          'iii. Measuring eye movement in laboratory trials',
          'iv. How coffee affects cortical oscillations',
        ],
        correctAnswer: 'i. Clearing away unnecessary neural clutter',
        evidenceParagraphId: 'D',
        evidenceQuote: 'Slow-wave sleep selectively weakens trivial synapses while preserving the strongest pathways',
        trapExplanationUz:
          'D paragraf keraksiz (trivial) bog‘lanishlarni zaiflashtirib, miyani tozalash ("signal-to-noise ratio"ni oshirish) haqida.',
      },
      {
        id: 'p2-q5',
        type: 'tfng',
        prompt: 'An afternoon nap provides exactly the same memory benefits as a full night of sleep.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correctAnswer: 'FALSE',
        evidenceParagraphId: 'E',
        evidenceQuote: 'it cannot fully replace a complete nocturnal cycle.',
        trapExplanationUz:
          'Tuzoq: E paragraf kunduzgi qisqa uyqu yordam berishini aytadi, lekin "cannot fully replace" (to‘liq o‘rnini bosa olmaydi) deydi. Savoldagi "exactly the same" noto‘g‘ri -> FALSE.',
      },
      {
        id: 'p2-q6',
        type: 'tfng',
        prompt: 'The synaptic homeostasis hypothesis was originally proposed by European researchers.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correctAnswer: 'NOT GIVEN',
        evidenceParagraphId: 'D',
        evidenceQuote: 'According to the synaptic homeostasis hypothesis, waking experience strengthens thousands of neural connections indiscriminately',
        trapExplanationUz:
          'Gipoteza nomi D paragrafda bor, lekin uni kim yoki qayerlik olimlar taklif qilgani yozilmagan. Demak, NOT GIVEN.',
      },
      {
        id: 'p2-q7',
        type: 'gap',
        prompt: 'The sleeping brain repeats a structured cycle roughly every ________ minutes.',
        wordLimit: 1,
        correctAnswer: 'ninety',
        acceptedAnswers: ['90'],
        evidenceParagraphId: 'A',
        evidenceQuote: 'cycles through tightly structured stages every ninety minutes.',
        trapExplanationUz:
          'Matnda "ninety" deb yozilgan (90 ham qabul qilinadi, lekin IELTSda matndagi so‘zni aynan ko‘chirish xavfsizroq).',
      },
    ],
  },
  {
    id: 'p3-ancient-navigation',
    number: 3,
    bandRange: 'Band 8.0–9.0',
    title: 'Wayfinding Without Instruments: Re-evaluating Polynesian Navigation',
    subtitle: 'How computer simulations, experimental voyages, and oral traditions overturned accidental-drift theories.',
    topicUz: 'Qadimgi Polineziya dengizchiligi va ilmiy bahslar',
    recommendedMinutes: 20,
    paragraphs: [
      {
        id: 'A',
        text: 'Long before European mariners ventured out of sight of land with magnetic compasses, Polynesian voyagers settled an oceanic triangle stretching from Hawai‘i to Aotearoa and Rapa Nui. In the mid-twentieth century, historian Andrew Sharp argued that this vast dispersal must have been accidental, claiming that double-hulled canoes lacked the durability for deliberate two-way expeditions and that one-way drift voyages driven by storms explained the archaeological record.',
      },
      {
        id: 'B',
        text: 'Sharp’s scepticism prompted rigorous counter-evidence from both computer modelling and experimental archaeology. Wind and current simulations conducted in the 1970s demonstrated that prevailing trade winds and equatorial currents flow predominantly from east to west; consequently, vessels drifting passively from South America or western Polynesia could scarcely have reached distant eastern islands without intentional tacking into adverse winds.',
      },
      {
        id: 'C',
        text: 'The most decisive refutation came in 1976 with the voyage of Hōkūle‘a, a replica traditional voyaging canoe guided by Micronesian master navigator Mau Piailug without a single modern instrument. Relying on a mental star compass, ocean swell refraction patterns, and the flight paths of land-nesting seabirds, Piailug steered the vessel over four thousand kilometres from Hawai‘i to Tahiti with pinpoint accuracy.',
      },
      {
        id: 'D',
        text: 'Linguistic and genetic analyses have since added nuance to this picture of deliberate exploration. Rather than a single continuous wave, settlement occurred in punctuated pulses separated by centuries, likely triggered by shifts in El Niño wind reversals that briefly opened favourable sailing corridors. Crucially, returning canoes carried not only prestige goods such as basalt adzes, but also updated mental maps of seasonal weather windows.',
      },
      {
        id: 'E',
        text: 'Today, cognitive anthropologists study non-instrument wayfinding as a sophisticated spatial framework rather than a mysterious instinct. Unlike Western chart-based navigation, which plots a vessel as a moving point on a static grid, the Micronesian and Polynesian etak system treats the canoe as stationary while reference islands glide past beneath rising and setting stars—a conceptual inversion that works remarkably well when no horizon landmarks exist.',
      },
    ],
    vocabulary: [
      {word: 'dispersal', ipa: '/dɪˈspɜːsəl/', meaningUz: 'tarqalish, ko‘chib joylashish'},
      {word: 'refutation', ipa: '/ˌrefjʊˈteɪʃən/', meaningUz: 'rad etish, inkor qiluvchi dalil'},
      {word: 'refraction', ipa: '/rɪˈfrækʃən/', meaningUz: 'to‘lqinlarning sinishi/yo‘nalish o‘zgarishi'},
      {word: 'punctuated', ipa: '/ˈpʌŋktʃueɪtɪd/', meaningUz: 'uzilib-uzilib davom etgan, davriy'},
      {word: 'inversion', ipa: '/ɪnˈvɜːʃən/', meaningUz: 'teskari ko‘rinishga keltirish'},
    ],
    questions: [
      {
        id: 'p3-q1',
        type: 'mcq',
        prompt: 'What was Andrew Sharp’s main claim about Polynesian settlement?',
        options: [
          'A. Navigators used primitive magnetic compasses.',
          'B. Islands were reached unintentionally when storms blew canoes off course.',
          'C. Double-hulled canoes were built specifically for return journeys.',
          'D. Trade winds made eastward travel effortless.',
        ],
        correctAnswer: 'B. Islands were reached unintentionally when storms blew canoes off course.',
        evidenceParagraphId: 'A',
        evidenceQuote: 'this vast dispersal must have been accidental, claiming that double-hulled canoes lacked the durability for deliberate two-way expeditions and that one-way drift voyages driven by storms explained the archaeological record.',
        trapExplanationUz:
          'Sharpning fikricha, suzishlar tasodifiy ("accidental") va bo‘ronlar sababli bir tomonlama ("one-way drift voyages driven by storms") bo‘lgan. C esa uning fikriga mutlaqo teskari.',
      },
      {
        id: 'p3-q2',
        type: 'tfng',
        prompt: 'Computer simulations in the 1970s supported Andrew Sharp’s drift theory.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correctAnswer: 'FALSE',
        evidenceParagraphId: 'B',
        evidenceQuote: 'vessels drifting passively from South America or western Polynesia could scarcely have reached distant eastern islands without intentional tacking into adverse winds.',
        trapExplanationUz:
          'Tuzoq: B paragraf boshida "rigorous counter-evidence" (qarshi dalil) deyilgan. Simulyatsiyalar Sharp nazariyasini qo‘llamagan, aksincha rad etgan ("could scarcely have reached ... without intentional tacking"). Demak FALSE.',
      },
      {
        id: 'p3-q3',
        type: 'tfng',
        prompt: 'Mau Piailug taught his navigation techniques to more than fifty Hawaiian apprentices after 1976.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correctAnswer: 'NOT GIVEN',
        evidenceParagraphId: 'C',
        evidenceQuote: 'guided by Micronesian master navigator Mau Piailug without a single modern instrument.',
        trapExplanationUz:
          'Mau Piailugning 1976-yilgi safari tasvirlangan, lekin undan keyin 50 dan ortiq shogird tayyorlagani haqida matnda hech narsa yo‘q -> NOT GIVEN.',
      },
      {
        id: 'p3-q4',
        type: 'gap',
        prompt: 'During the 1976 voyage, Piailug used stars, ocean swells, and the flight routes of ________ to locate Tahiti.',
        wordLimit: 2,
        correctAnswer: 'land-nesting seabirds',
        acceptedAnswers: ['seabirds'],
        evidenceParagraphId: 'C',
        evidenceQuote: 'the flight paths of land-nesting seabirds, Piailug steered the vessel over four thousand kilometres from Hawai‘i to Tahiti',
        trapExplanationUz:
          '"flight paths" = "flight routes". 2 so‘z limitiga "land-nesting seabirds" (defisli so‘z IELTSda 1 so‘z sanaladi) yoki "seabirds" mos keladi.',
      },
      {
        id: 'p3-q5',
        type: 'heading',
        prompt: 'Choose the best heading for Paragraph D:',
        options: [
          'i. Intermittent waves of migration shaped by climate shifts',
          'ii. Why basalt adzes were useless on long voyages',
          'iii. How European mariners copied Polynesian canoes',
          'iv. The construction of double-hulled vessels',
        ],
        correctAnswer: 'i. Intermittent waves of migration shaped by climate shifts',
        evidenceParagraphId: 'D',
        evidenceQuote: 'settlement occurred in punctuated pulses separated by centuries, likely triggered by shifts in El Niño wind reversals',
        trapExplanationUz:
          '"punctuated pulses" = "intermittent waves", "El Niño wind reversals" = "climate shifts". Paragraf ko‘chish to‘lqinlari va iqlim o‘zgarishi haqida.',
      },
      {
        id: 'p3-q6',
        type: 'mcq',
        prompt: 'How does the etak spatial framework differ from Western chart-based navigation?',
        options: [
          'A. It relies on written maps stored inside the canoe.',
          'B. It imagines the canoe staying still while islands move past.',
          'C. It ignores star positions near the horizon.',
          'D. It requires at least two magnetic compasses.',
        ],
        correctAnswer: 'B. It imagines the canoe staying still while islands move past.',
        evidenceParagraphId: 'E',
        evidenceQuote: 'the Micronesian and Polynesian etak system treats the canoe as stationary while reference islands glide past beneath rising and setting stars',
        trapExplanationUz:
          '"stationary" = "staying still", "glide past" = "move past". E paragrafdagi "conceptual inversion" aynan shu fikrni bildiradi.',
      },
      {
        id: 'p3-q7',
        type: 'gap',
        prompt: 'Returning voyagers brought back valuable items such as ________ alongside weather knowledge.',
        wordLimit: 2,
        correctAnswer: 'basalt adzes',
        evidenceParagraphId: 'D',
        evidenceQuote: 'returning canoes carried not only prestige goods such as basalt adzes, but also updated mental maps',
        trapExplanationUz:
          '"prestige goods such as" dan keyin matnda "basalt adzes" keladi (2 so‘z).',
      },
    ],
  },
];
