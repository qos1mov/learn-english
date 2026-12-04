# FINAL_REPORT - LearnEnglish ROADMAP

> Bu hisobot faqat haqiqatda ishga tushirilgan buyruqlar natijasiga asoslangan. Roadmap 100% bajarilmagan.

## 1. Git holati

- Branch: `feat/complete`
- main (push oldidan): `d5b5066` (origin/main bilan bir xil, feat/complete uning davomi, fast-forward mumkin)
- Roadmap bajarilishi (docs/TRACEABILITY.md): **16 PASS / 93 qator = 17.2%**. PARTIAL 41, BLOCKED 7, NOT STARTED 29.

## 2. Tekshiruvlar (HEAD 1a37d2e, loglar /tmp/le-final/*.log)

| Tekshiruv | Natija |
|---|---|
| `npx tsc -b` (scripts/ ham kiradi) | exit 0 |
| `npm test` | 52 fayl, 935/935 |
| `STRICT_CLIPS=1 npm test` | 52 fayl, 935/935 |
| `npm run validate:content` | 0 xato, 0 ogohlantirish; Language QA 1939 matn, 0 agreement, 0 answer-key, 0 reused |
| `npm run build` | exit 0, eng katta chunk 311.05 kB (gzip 93.15 kB) |
| dist secret grep | 0 ta fayl |
| `supabase/tests/run-local.sh` | ISHGA TUSHIRILMADI: 127.0.0.1:5432 da lokal Postgres yo'q |

## 3. Audio

Kokoro `onnx-community/Kokoro-82M-v1.0-ONNX`, ovoz `af_heart`. Spoken texts 1947, manifest 1947, mp3 1947; missing 0, orphan 0, unreferenced 0, zero-byte 0, shared 0. Eslatma: `ffmpeg-static` postinstall bloklangan, audio yaratish uchun `FFMPEG_BIN=/usr/bin/ffmpeg npm run audio`. `audio:audit` skripti (silencedetect, clipping) hali yozilmagan. Inson tinglash QA: PENDING.

## 4. Kontent (validate:content, o'rgatilgan so'zlar kumulyativ)

```
  A1: lessons 59/45-60 ok, vocab 450/450-600 ok, reading 20/20-25 ok, listening 25/25-35 ok, speaking 25/25-35 ok, writing 20/20-25 ok
  A2: lessons 13/55-70 below, vocab 514/700-900 below, reading 2/25-35 below, listening 2/30-40 below, speaking 3/30-40 below, writing 2/25-35 below
  B1: lessons 6/65-85 below, vocab 547/1000-1300 below, reading 2/35-45 below, listening 2/40-50 below, speaking 3/35-45 below, writing 2/30-40 below
  B2: lessons 5/75-95 below, vocab 586/1500-2000 below, reading 2/40-55 below, listening 2/45-60 below, speaking 3/40-55 below, writing 2/35-45 below
  C1: lessons 5/80-110 below, vocab 619/2000-2500 below, reading 2/50-65 below, listening 2/55-70 below, speaking 3/45-60 below, writing 2/40-55 below
  C2: lessons 3/80-110 below, vocab 648/2500-Infinity below, reading 2/55-70 below, listening 2/60-80 below, speaking 3/50-65 below, writing 2/45-60 below
```

A1: 11 unit, 59 dars, 450 o'rgatilgan so'z (validatorda majburiy), reading 20, listening 25, speaking 25, writing 20, talaffuz mashqlari 12, checkpointlar 5 (4 unit tekshiruvi + yakuniy A1, 32 savol). A2-C2 maqsaddan ancha past: bular hali prototip.

## 5. Bo'limlar holati

| Bo'lim | Holat | Izoh |
|---|---|---|
| Phase 0-3 | PASS | baseline, xavfsizlik tuzatishlari, placement, 30 kunlik A1 yo'li |
| Phase 4 (A1) | PASS (texnik) | inson lingvistik tekshiruvi PENDING |
| Phase 5 | PARTIAL | reviewPlan.ts bor; Bilmayman tugmasi, Home qaytish rejasi, hisobot=yozuvlar testi yo'q |
| Phase 6 audio | PARTIAL | strict coverage bor; audit skripti va transcript fallback yo'q |
| Phase 7 writing | PARTIAL | |
| Phase 8 tutor/coach | PARTIAL | deterministik izohlar banki, coach copy lint yo'q |
| Phase 9 (A2, B1) | NOT STARTED | |
| Phase 10 (B2-C2) | NOT STARTED | |
| Phase 11 hardening | PARTIAL | CI va CSP bor; viewport QA va to'liq secret scan qayta ishga tushirilmadi |
| 22 Speaking Studio | NOT STARTED | ASR endpoint va recorder yo'q |
| 23 Platforma | PARTIAL / NOT STARTED | |
| 24 IELTS va C2 | NOT STARTED | faqat B2 qulfi mavjud |

## 6. Xavfsizlik

- dist da maxfiy kalit topilmadi; `.env*` git'da kuzatilmaydi.
- Shell tarixidagi `cur_env` tokenlarini egasi bekor qilishi kerak: BLOCKED (owner).
- GitHub 27 Dependabot ogohlantirishi (3 critical, 20 high, 4 moderate): ko'rib chiqilmagan.

## 7. Inson va tashqi tekshiruvlar

Lingvistik tekshiruv, audio tinglash QA, IELTS/CEFR ekspert kalibrovkasi, AI va ASR provayderni jonli tekshirish: barchasi PENDING yoki BLOCKED.

## 8. Cheklovlar

- A2-C2 kontent hajmi roadmap maqsadlaridan juda past.
- Phase 5 moduli Home va ReviewSession ga to'liq ulanmagan.
- Vizual viewport QA bu bosqichda qilinmadi (egasi preview'ni rad etdi).
- RLS testlari lokal DB yo'qligi sababli qayta ishga tushirilmadi.

## 9. Commitlar (origin/main..HEAD)

```
9c56e6e docs(progress): remove duplicated Phase 5 entry
1a37d2e feat(phase5): order daily reviews by priority (overdue and error weight)
bdf53a9 feat(phase5): order daily reviews by priority (overdue and error weight)
f3bf2c3 feat(phase5): review planning module (not-recalled, priority cap, return plan, two-day mastery, tz day key)
967c759 docs(progress): Phase 4 A1 close-out counts
9d6aa1f feat(a1): unit checks and final A1 assessment
b419625 feat(a1): reach 450 taught headwords with clips; enforce A1 targets
37ff4c5 feat(a1): teach 31 unpractised headwords; count only taught vocabulary
957682e docs(batch-0): traceability matrix and baseline gate counts
45d484c feat(a1): pronunciation and alphabet drills (batch 1)
f7e8748 docs(phase-4): record A1 batches 6-7, skill items and the listening audio fix; Phase 4 stays PARTIAL
8f5428d feat(listening): Kokoro clips for every level dialogue line, per-line play buttons, transcript hidden until answers are checked
410a500 feat(a1): 8 listening dialogues, 7 speaking tasks and 6 writing tasks (listening 25, speaking 25, writing 20)
9c00dee feat(a1): six original A1 reading texts with evidence-checked questions (reading 14 to 20), unique titles
7de2930 feat(a1): week-7 unit (farm and wild animals, nature, describing words, school subjects) with 2 reading, 3 listening, 3 speaking, 2 writing and Kokoro clips
86c878c feat(a1): week-6 unit (kitchen, vegetables, hobbies, place words, feeling unwell) with 2 reading, 3 listening, 3 speaking, 2 writing and 95 Kokoro clips
e71c852 docs(progress): sections 22-24 gap matrix from code inventory and baseline gates at 8d4d627
8d4d627 docs(roadmap): add owner sections 22-24 (Speaking Studio, platform expansion, IELTS/C2)
6145b32 test(guided-day): double tap marks a step once and a reload resumes at the next step
68119a3 feat(guided-day): Home and the guided-day screen read the versioned state; exact resume, cross-tab updates and idempotent step completion
3cfab7f feat(guided-day): versioned v2 state with v1 migration, exact-step resume, idempotent day:stepId completion and cross-tab merge
a4f09aa docs(phase-5): record one-button Home, IELTS lock below B2 and gate results
e74cabd test(home): exactly one primary button in start, continue and done states; done links to the daily report
d47400d feat(home): one primary guided-day button with start, continue and done states, one progress line, extras collapsed; remove the four IELTS cards
87fcf08 fix(guided-day): route A1-B1 skill steps to the level exercises, add the today route, plain Bajarildi label; test B2 opens IELTS screens
f0a9c93 test(ielts): A1 learner on reading, listening and speaking sees the Uzbek lock notice and no band number
575b373 fix(ielts): lock Reading, Listening and Speaking IELTS screens below B2 with an Uzbek notice; parse unit levels like A1 · IELTS 3.5 so learner level is no longer always A1
1f26d42 test(exam): exam route renders every A1 reading and listening task from a1.json
b04fd9a docs(progress): record that level skill items were unreachable until the exam route, and the open Home/IELTS-band issues
0979a41 fix(home): add the Daraja mashqlari link to the level exam route (missing from 83b8951)
83b8951 fix(routes): route the level exam screen so A1 reading, listening, speaking and writing items are reachable; Uzbek Home link
1446927 docs(phase-4): record A1 batch 5 and language QA counts, keep Phase 4 PARTIAL
f73c9b6 feat(a1): week-5 unit (months, seasons, body, countries and languages, transport, clothes, can/cant, present continuous, short messages) with 2 reading, 3 listening, 3 speaking, 2 writing; move swim, run, ride from A2
e997a4a feat(qa): agreement, answer-key and reused-example checks in validate:content and a course-wide test; give six reused A1 examples their own sentences
619b9eb docs(phase-3): record A1 batches 2-4 counts and gates, mark Phase 3 PASS and Phase 4 PARTIAL
e52d9d4 feat(a1): days 22-30 unit (food, like/dont like, have/has, routine, he/she -s, do/does, directions, day-30 checkpoint); move 14 everyday A2 headwords into A1 with A1 examples
9588235 feat(a1): days 15-21 unit (classroom objects, these/those, days of the week, telling the time, rooms, there is/are, week-3 review) with 2 reading, 2 listening, 2 speaking, 2 writing
342b057 feat(a1): days 8-14 unit (numbers to 100, spelling, family, possessives, jobs, week-2 review) with 2 reading, 2 listening, 2 speaking, 2 writing and 94 clips
4c2a0d8 docs(phase-3): dedupe Phase 2 evidence, record A1 days 1-7 batch, mark Phase 3 PARTIAL
9107bca feat(a1): days 1-7 beginner unit (greetings, be-verb, a/an, numbers) with 49 Kokoro clips
087883c fix(mastery): float tolerance on the 80% unit threshold; first unit always open and started units stay open after reorder
cd38033 docs(phase-2): record audio anchor, Uzbek labels and viewport evidence, mark Phase 2 PASS
8801359 docs(progress): mark P2 flow test and 3.2 viewport rows PASS with evidence
6143edc docs(phase-2): record audio anchor, Uzbek labels and viewport evidence, mark Phase 2 PASS
341f8d9 fix(placement): mark Uzbek options of the audio anchor lang uz; test text fallback and clip prompt
88edf25 fix(home): Uzbek Darajamni aniqlash link with 44px target
94d4047 feat(placement): optional audio anchor in stage A with text fallback, Uzbek play-button labels, Good morning clip
37280a6 docs(progress): merge Phase 2 sections, update P2/3.2/4.4 matrix rows, record re-baseline at 7c382ff
7c382ff feat(i18n): Uzbek navigation and lesson-chrome labels, English-label regression test, explicit B1 re-entry for do
3c75d60 docs(phase-2): record onboarding and placement evidence, mark Phase 2 PARTIAL
f00e82e docs(phase-2): record onboarding and placement evidence, mark Phase 2 PARTIAL
88ce589 feat(i18n): Uzbek login and signup copy, html lang uz
add8624 feat(onboarding): Uzbek first-run choice with one-tap Noldan boshlayman, persisted start choice and onboarding tests
ddca9c0 feat(placement): staged A1-first adaptive placement with neutral Bilmayman/skip, Noldan boshlayman and conservative scoring
dd345a7 docs(phase-1): record correctness and security evidence, mark Phase 1 PASS
263aec7 fix(db): validate saved progress schema version and learnerId in le_save_progress; document AI_GLOBAL_DAILY_LIMIT
5b46d4e fix(api): ticket-based AI allowance refund without service key, global daily cap, and DB tests for every supabase/tests file
f01bf69 fix(content): shared English inflection with CVC doubling, -s/-es, -ing and plural rules plus spelling-class tests
01d176f chore(phase-0): add content inventory validator, baseline evidence and traceability matrix
```

## 10. Push va PR holati

Reviewer tasdig'idan keyin to'ldiriladi.

## Whisper speech-to-text (2026-12-04)

- PASS (pipeline): live signed-in transcription on production returned 200 with 6/6 words and word timestamps; quota decreased per call; unauthenticated call 401.
- Provider: Groq whisper-large-v3-turbo, language en, temperature 0, no prompt. Caps below the free plan: 1000 requests/day global, 30 requests and 600 s per learner.
- Not yet evidenced: accuracy on real learner pronunciation; Speaking UI with a real microphone. Human reviews PENDING.
