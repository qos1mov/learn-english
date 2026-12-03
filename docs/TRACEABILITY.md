# Traceability matrix - ROADMAP.md to code, tests and evidence

Branch `feat/complete`. Seeded 2026-12-02 at commit 45d484c from the actual tree (`ls src/lib src/screens api`, `git ls-files '*.test.*'`, `npm run validate:content`), not from earlier PROGRESS claims. Statuses: PASS, PARTIAL, BLOCKED, NOT STARTED. Each batch updates this file with its commit and exact test counts.

Baseline at 45d484c: tsc 0; `npm test` 920/920 (49 files); `STRICT_CLIPS=1 npm test` 920/920; validate:content 0 errors, 0 warnings; build 0. Audio: 1787 spoken texts, 1787 manifest entries, 1787 mp3, 0 missing, 0 orphan, 0 zero-byte.

Measured content (validate:content):

| Level | Units | Lessons | Unique headwords (new) | Cumulative | Reading | Listening | Speaking | Writing | Retrieval |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A1 | 11 | 59 | 370 | 370 | 20 | 25 | 25 | 20 | 767 |
| A2 | 5 | 13 | 82 | 452 | 2 | 2 | 3 | 2 | 148 |
| B1 | 4 | 6 | 33 | 485 | 2 | 2 | 3 | 2 | 74 |
| B2 | 3 | 5 | 46 | 531 | 2 | 2 | 3 | 2 | 71 |
| C1 | 3 | 5 | 35 | 566 | 2 | 2 | 3 | 2 | 71 |
| C2 | 3 | 3 | 31 | 597 | 2 | 2 | 3 | 2 | 49 |

## Phases 0-3 (section 14)

| Requirement | Files | Evidence | Remaining | Status |
|---|---|---|---|---|
| P0 baseline, inventory, scan | PROGRESS.md, scripts/content-inventory.ts | gates rerun at 45d484c | - | PASS |
| P1 regular past, inflection audit, regression tests | src/content/inflect.test.ts, regularPast.test.ts | 920/920 | - | PASS |
| P1 Supabase save path, payload bounds, RLS | supabase/migrations/*, supabase/tests/rls.sql | run-local.sh (recorded in Phase 1) | rerun in Phase 11 | PASS |
| P1 AI endpoint auth/validation/rate limit/refund | api/_lib/{auth,validate,rateLimit,tutorHandler}.ts | api/__tests__/{tutor,allowance}.test.ts | - | PASS |
| P2 zero-start choice, A1 anchors, Bilmayman/skip, conservative result | src/screens/WelcomeChoice.tsx, src/lib/placement.ts, src/content/placementTest.ts | onboarding.test.tsx, placement.test.ts | optional audio anchor | PASS |
| P3 days 1-7 path and checkpoint | a1.json, src/lib/guidedDay.ts | a1.test.ts | human linguistic review | PASS (human review PENDING) |

## Phase 4 - A1 days 8-30

| Requirement | Files | Evidence | Remaining | Status |
|---|---|---|---|---|
| Days 8-14, 15-21, 22-30 | a1.json | a1.test.ts (days 1-30 path) | - | PASS |
| 45-60 lessons in 10-14 units | a1.json | 59 lessons, 11 units | - | PASS |
| 450-600 unique headwords | a1.json, content-inventory.ts | 450 taught headwords (taughtHeadwords metric, A1 enforced), b419625 | - | PASS |
| Reading 20-25, listening 25-35 | a1.json | 20 / 25 | - | PASS |
| Speaking 25-35, writing 20-25 | a1.json | 25 / 20 | - | PASS |
| Pronunciation drills 10-15 | a1.json, a1Pronunciation.test.ts, LevelExamScreen.tsx | 12 drills, commit 45d484c | - | PASS |
| Unit checks (4-6) + final A1 assessment | a1.json checkpoints, CheckpointPanel.tsx, LevelExamScreen.tsx | 4 unit checks + final A1 (32 questions), a1Checkpoints.test.ts, CheckpointPanel.test.tsx, 9d6aa1f | human review | PASS |
| Per-batch content/audio QA | validate:content, STRICT_CLIPS | 0 errors, 0 missing | review packet docs/review/a1-linguistic-review.md | PARTIAL |

## Phase 5 - guided day and mastery (7.2-7.7)

| Requirement | Files | Evidence | Remaining | Status |
|---|---|---|---|---|
| Home CTA bound to guided day, 3 states | LearnerHome.tsx, guidedDay.ts | homeCta.test.tsx | verify against 7.2 | PARTIAL |
| Exact resume, versioned state, cross-tab | guidedState.ts | guidedState.test.ts | double tap, cross-tab cases | PARTIAL |
| Formative vs unit mastery (2 attempts, different days) | mastery.ts, reviewPlan.ts (two-day mastery) | mastery.test.ts, reviewPlan.test.ts | wire two-day rule into unit unlock | PARTIAL |
| SRS ladder 1/2/4/7/14/30, error category, mode rotation, guess flag | srs.ts, reviewTasks.ts, reviewPlan.ts (not-recalled grading) | srs.test.ts, reviewPlan.test.ts | Bilmayman button in ReviewSession, error category | PARTIAL |
| Review cap 15, priority order | guidedDay.ts DAILY_REVIEW_CAP, reviewPlan.ts prioritizedReviews, reviewTasks.ts | reviewPlan.test.ts, guidedDay.test.ts, bdf53a9 | - | PASS |
| Missed day no debt, 3-5 reviews, long-break diagnostic | reviewPlan.ts planForReturn | reviewPlan.test.ts (f3bf2c3) | wire into Home / guided day | PARTIAL |
| Daily report from saved records only | DailyReportScreen.tsx, activity.ts | activity.test.ts | report-equals-records test | PARTIAL |
| Timezone / DST day boundary | dates.ts, clock.ts | dates.test.ts | DST boundary tests | PARTIAL |

## Phase 6 - audio (9.3)

| Requirement | Files | Evidence | Remaining | Status |
|---|---|---|---|---|
| Spoken text inventory | src/content/spoken.ts, content-inventory.ts | 1787 texts | machine-readable per-source report | PARTIAL |
| Linguistic audit of all levels and transforms | src/content/qa.test.ts | Language QA 1827 texts, 0 agreement errors | pronoun-transform sweep report | PARTIAL |
| Clip key / manifest integrity, hash collision | clipKey.ts, validate:content | 0 shared clip files | collision check before write | PARTIAL |
| ffprobe decode, silence, clipping, duration | - | - | tools/tts/audit-audio.ts, `npm run audio:audit` | NOT STARTED |
| Pinned model/voice/speed/dtype/ffmpeg | tools/tts/config.json | model + voice in validate output | docs/audio/REPRODUCIBILITY.md | PARTIAL |
| Resumable generation, reject zero-byte | tools/tts/make-audio.ts | - | temp-file + rename | NOT STARTED |
| Strict clip coverage | src/content/lab.test.ts | STRICT_CLIPS 920/920 | - | PASS |
| Playback fallback to transcript | PlayButton.tsx | - | component test | NOT STARTED |
| Human listening QA | - | - | docs/review/audio-listening-qa.md | BLOCKED (human listener) |

## Phase 7 - writing (8.x)

| Requirement | Files | Evidence | Remaining | Status |
|---|---|---|---|---|
| A1 one sentence, tiles, no timer | writing.ts, WritingScreen.tsx | writing.test.ts, writing.test.tsx | verify 8.4 list | PARTIAL |
| A2/B1 connected writing | writing.ts | writing.test.ts | - | PARTIAL |
| IELTS writing only from B2 | ieltsGate.ts | ieltsGate.test.ts | - | PARTIAL |
| Offline checker limit shown | writingCheck.ts | writingCheck.test.ts | UI notice test | PARTIAL |
| Flexible alternatives, no false negatives | writingCheck.ts requiredAnyOf | writingCheck.test.ts | false-negative cases | PARTIAL |
| Draft persistence and version compare | WritingScreen.tsx | - | reload + diff tests | PARTIAL |

## Phase 8 - tutor and coach (10.x)

| Requirement | Files | Evidence | Remaining | Status |
|---|---|---|---|---|
| Supportive coach copy | coach.ts | coach.test.ts | banned-word lint | PARTIAL |
| Deterministic A1/A2 error explanations | - | - | local explanation bank | NOT STARTED |
| Fallback chain and explicit error states | tutorClient.ts, TutorScreen.tsx | tutor.test.tsx | 7 states | PARTIAL |
| Server-only credentials and validation | api/_lib/tutorHandler.ts, validate.ts | api/__tests__/tutor.test.ts | - | PASS |
| Limit/timeout/refund/outage tests | api/_lib/rateLimit.ts | allowance.test.ts | timeout and outage cases | PARTIAL |
| Tutor cannot change level or mastery | - | - | test | NOT STARTED |
| A1 concise answer bound | tutorHandler.ts prompt | - | length bound + test | NOT STARTED |

## Phases 9-11

| Requirement | Files | Evidence | Remaining | Status |
|---|---|---|---|---|
| A2 55-70 lessons + skill targets | a2.json | 13 lessons | content expansion | NOT STARTED |
| B1 65-85 lessons + skill targets | b1.json | 6 lessons | content expansion | NOT STARTED |
| Cumulative vocab and prerequisite map | content-inventory.ts | cumulative column exists | docs/curriculum/prerequisites.json | PARTIAL |
| B2 75-95, C1/C2 80-110 lessons | b2/c1/c2.json | 5 / 5 / 3 | content expansion | NOT STARTED |
| External CEFR review | - | - | reviewer packet | BLOCKED (external reviewer) |
| CI quality gates | .github/workflows/ci.yml, deploy.yml | file exists | add validate:content, strict clips, RLS job | PARTIAL |
| Security headers / CSP | vercel.json | CSP, nosniff, frame DENY, Permissions-Policy | header test | PARTIAL |
| Bundle / lazy loading | vite.config.ts, routes | largest chunk 295.87 kB | lazy-load new labs/simulator | PARTIAL |
| Viewport and accessibility QA (4 widths) | - | Phase 2 screens only | all learner screens | PARTIAL |
| Final secret scan, diff review, release report | - | - | at release | NOT STARTED |
| Owner approval for merge/deploy | - | - | owner decision | BLOCKED (owner) |
| Token revocation from shell history | RECOVERY_REPORT.md | - | owner rotates tokens | BLOCKED (owner) |

## Section 22 - Speaking Studio

No MediaRecorder, getUserMedia or transcription code exists (`grep -rl 'MediaRecorder|getUserMedia|transcrib|whisper' src api` returns nothing). Existing: src/lib/speaking.ts, SpeakingScreen.tsx, api/_lib/speakingHandler.ts (text feedback).

| Subsection | Remaining | Status |
|---|---|---|
| 22.1 SpeechToText interface, server-side Whisper, limits, schema | api/_lib/speech/*, api/speech/transcribe.ts | NOT STARTED |
| 22.2 Recorder UX, consent, states, transcript edit | SpeakingStudio screen | NOT STARTED |
| 22.3 A1-C2 speaking progression and rubrics | level JSON speaking bank | PARTIAL (3 tasks per level above A1) |
| 22.4 Honest feedback, no transcript-derived pronunciation score | deterministic feedback | NOT STARTED |
| 22.5 Pronunciation/listening link | A1 drills exist (45d484c) | PARTIAL |
| 22.6 Attempt records, SRS, error notebook | - | NOT STARTED |
| 22.7 Privacy: no audio storage by default, delete history | - | NOT STARTED |
| 22.8 Limits, idempotency, metrics, accessibility | - | NOT STARTED |
| 22.9 Test matrix | mocked provider tests | NOT STARTED |
| 22.9 Real-device matrix, consented test corpus, WER, live staging smoke | - | BLOCKED (devices, consented audio, provider key) |
| 22.10 Pronunciation scoring | stays disabled without validation | BLOCKED (scientific validation) |

## Section 23 - platform expansion

| Subsection | Existing | Status |
|---|---|---|
| 23.1 Unified curriculum map | levels/*.json | PARTIAL |
| 23.2 Grammar Studio | grammar.ts, Tenses.tsx | PARTIAL |
| 23.3 Vocabulary & Phrase Studio | Words.tsx, srs.ts | PARTIAL |
| 23.4 Reading Lab | reading.ts, ReadingScreen.tsx | PARTIAL |
| 23.5 Listening Lab | listening.ts, ListeningScreen.tsx | PARTIAL |
| 23.6 Writing Studio | writing.ts, WritingScreen.tsx | PARTIAL |
| 23.7 Pronunciation Foundation | A1 drills only | PARTIAL |
| 23.8 Practical English | - | NOT STARTED |
| 23.9 Learner Toolkit (dictionary, notebook, saved items) | - | NOT STARTED |
| 23.10 Adaptive weekly plan | guidedDay.ts (daily only) | PARTIAL |
| 23.11 Assessment item bank and dashboard | mastery.ts gradeLevelExam | PARTIAL |
| 23.12 Content ops, review status per item | content-inventory.ts | PARTIAL |
| 23.13 Accessibility and localization | Uzbek UI | PARTIAL |
| 23.14 Data export / delete account, offline states | state/sync.ts | NOT STARTED |
| 23.15 Privacy-safe analytics | activity.ts | PARTIAL |
| 23.16 Release gate | - | NOT STARTED |

## Section 24 - IELTS and C2

| Subsection | Existing | Status |
|---|---|---|
| 24.1 IELTS and CEFR tracks, B2 gate | ieltsGate.ts, IeltsGate.tsx | PARTIAL |
| 24.2 Listening task types, evidence, exam vs practice | listening.ts | NOT STARTED |
| 24.3 Reading task types, TFNG evidence locator | reading.ts | NOT STARTED |
| 24.4 Writing Task 1/2, four criteria, revision cycle | writing.ts | NOT STARTED |
| 24.5 Speaking Parts 1-3 | speaking.ts | NOT STARTED |
| 24.6 C1/C2 content standard | c1/c2.json | NOT STARTED |
| 24.7 Exam simulator | - | NOT STARTED |
| 24.8 Diagnostic, plan, readiness report | - | NOT STARTED |
| 24.9 Error notebook, portfolio | - | NOT STARTED |
| 24.10 External validation, calibration, pilot | - | BLOCKED (examiners, pilot cohort) |
