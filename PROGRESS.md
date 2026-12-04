# Progress — `feat/complete`

Execution log for ROADMAP.md (sections 0–21). Every number below was measured on this branch with the command shown; historical numbers from earlier reports are not reused.

## Phase 0 — safe baseline and inventory (2026-12-02)

### Repository state

| Check | Measured |
|---|---|
| `pwd` | `/home/muhamad/DEV/LearnEnglish` |
| Branch at session start | `main` (not `feat/complete` as ROADMAP 1.1 says) |
| `git rev-parse main feat/complete` | both `d5b5066` (`feat: complete guided learning and AI tutor foundation`) |
| Uncommitted work at start | none: `git status --short` was empty (ROADMAP 1.1 says there is uncommitted work; that is stale, it was committed in d5b5066) |
| Action | `git switch feat/complete` (lossless, both refs equal). `main` is not edited. |
| Remote | `origin https://github.com/qos1mov/learn-english.git` (no push in this task) |
| Other worktrees / branches left untouched | `feat/writing` worktree (Gemini CLI path), `feat/coach`, `feat/levels`, `recovery/2026-12-02`, `vendor/curialy` |

### Baseline gates (on `feat/complete` @ d5b5066, before any change)

| Command | Exit | Result |
|---|---:|---|
| `npx tsc -b` | 0 | no errors |
| `npm test` | 0 | Test Files 38 passed (38), Tests 519 passed (519) |
| `STRICT_CLIPS=1 npm test` | 0 | Test Files 38 passed (38), Tests 519 passed (519) |
| `npm run build` | 0 | built in 7.28 s; largest chunk `vendor-react` 223.62 kB; no chunk over 500 kB, no chunk-size warning |
| `bash supabase/tests/run-local.sh` | 0 | throwaway `initdb` Postgres on a socket: `rls.sql: all assertions passed` |
| `npm run typecheck` (new) | 0 | same as `tsc -b` |
| `npm run validate:content` (new) | 0 | 0 errors, 1 warning (see below) |

The historical figures in ROADMAP 1.7 (248/248, 298/298, 136 missing clips) belong to earlier snapshots; the current tree is 519/519 with 0 missing clips.

### Content inventory (`npm run validate:content`, `scripts/content-inventory.ts`)

Headwords are case-folded and deduplicated across levels; `new` is what a level adds to the cumulative set. Retrieval items = lesson exercises + reading questions + listening questions + exam questions.

| Level | Units | Lessons | Word entries | Verb entries | Unique headwords | New | Cumulative | Reading | Listening | Speaking | Writing | Lesson exercises | Exam Q | Retrieval items |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A1 | 4 | 9 | 97 | 12 | 109 | 109 | 109 | 2 | 2 | 3 | 2 | 90 | 8 | 110 |
| A2 | 5 | 13 | 55 | 44 | 99 | 99 | 208 | 2 | 2 | 3 | 2 | 128 | 8 | 148 |
| B1 | 4 | 6 | 26 | 8 | 34 | 33 | 241 | 2 | 2 | 3 | 2 | 53 | 8 | 74 |
| B2 | 3 | 5 | 30 | 16 | 46 | 46 | 287 | 2 | 2 | 3 | 2 | 50 | 8 | 71 |
| C1 | 3 | 5 | 26 | 9 | 35 | 35 | 322 | 2 | 2 | 3 | 2 | 50 | 8 | 71 |
| C2 | 3 | 3 | 20 | 11 | 31 | 31 | 353 | 2 | 2 | 3 | 2 | 30 | 8 | 49 |
| **Total** | 22 | 41 | | | 353 | | | 12 | 12 | 18 | 12 | | | 523 |

- Reference checks (lesson `newItems` + exercise item/verb ids against the compiled course): 541, 0 broken.
- Duplicate structural ids (unit, lesson, reading, reading question, listening, speaking, writing, exam): 0.
- Identical lessons: 0. Near-duplicate lesson pairs (token Jaccard >= 0.85): 0.
- Warning: B1 re-lists the headword `do`, already introduced in A2 (re-entry, not a new word; counted once).
- The section 1.2 table matches these counts for units, lessons, word entries and skills. The "words" column there counts word entries only; the unique headword count including verbs is above.

Against the section 5.2 / section 6 targets every level is far below range (A1: 9 of 45–60 lessons, 109 of 450–600 headwords, 2 of 20–25 reading). The course is a prototype skeleton, as ROADMAP 1.2 states.

### Audio inventory

| Measure | Count |
|---|---:|
| `spokenTexts()` (distinct normalised texts) | 940 |
| Manifest entries | 940 |
| MP3 files in `public/audio/tts` | 940 |
| Spoken texts without a clip | 0 |
| Manifest entries no longer spoken (orphan) | 0 |
| MP3 files not referenced by the manifest | 0 |
| Manifest entries pointing at a missing file | 0 |
| Zero-byte MP3s | 0 |
| Two texts sharing one clip file | 0 |
| Voice / model | `af_heart` / `onnx-community/Kokoro-82M-v1.0-ONNX` |

Coverage only; decode (ffprobe), linguistic audit and human listening QA are Phase 6. `ffmpeg` and `ffprobe` are present at `/usr/bin`.

### Redacted secret scan

| Check | Result |
|---|---|
| `git ls-files \| grep -E '(^\|/)\.env'` | `.env.example` only |
| `.env.local` | untracked, ignored by `.gitignore` |
| `.env*` ever committed (all branches) | `.env.example` only |
| Tracked tree: OpenAI-style, Curialy `cur_env_`, private key, GitHub, AWS, Supabase secret, key assignments | 0 hits |
| Tracked tree: JWT-shaped strings | 3 files: `api/__tests__/{tutor,speaking-feedback,writing-feedback}.test.ts`, one `TOKEN` constant each. Classified as fake fixtures: payload does not decode to JSON, signature is 9 characters (a real HS256 signature is 43). |
| History, all local branches | the same 3 fixture files only (commits d5b5066, 58375fd, 851b537) |

No value was printed. Owner action still open from RECOVERY_REPORT.md: the shell command-history log (outside the repo) held three Curialy connection tokens; they should be revoked by the owner. They are not in the repository.


## Phase 1 — correctness and security blockers (2026-12-02)

Commits on feat/complete: f01bf69 (inflection), 5b46d4e (AI allowance tickets, global cap), 263aec7 (save shape, .env.example).

| Check | Result |
|---|---|
| npx tsc -b | exit 0 |
| npm test | 40 files, 558/558 passed |
| STRICT_CLIPS=1 npm test | 40 files, 558/558 passed |
| npm run validate:content | exit 0, 0 errors |
| bash supabase/tests/run-local.sh | exit 0; rls.sql and ai_tickets.sql: all assertions passed; migrations idempotent (applied twice) |

Notes:
- Track value check already existed (public_auth.sql: track_id in (g1,g2)); profile updates are revoked.
- The global cap (AI_GLOBAL_DAILY_LIMIT, default 5000) returns 503 ai_busy and does not charge the learner.
- Legacy le_ai_consume/le_ai_refund kept for databases where the ticket migration is not yet applied.
- Migrations are not applied to any real Supabase project from here: owner deploys them.

### Phase 2 closure (commits 94d4047, 88edf25, 341f8d9)

- Audio anchor: stage A item `pa-listen-morning` (replaces `pa-yes`, stage A stays at 5). Text is collected by spokenTexts(); clip f17ab010.mp3, 0.67 s, ffprobe decodes, 941 clips total. Generated with `FFMPEG_BIN=/usr/bin/ffmpeg npm run audio` (ffmpeg-static binary absent).
- Fallback: with no clip and no voice the English text is shown (lang="en"); with a clip the prompt is "Nimani eshitdingiz?". Tests: src/screens/onboarding.test.tsx (2 new). Options carry lang="uz".
- Uzbek labels: PlayButton (So‘zni eshitish, Sekin eshitish, So‘zni ko‘rsatish), SentenceTasks (Gapni eshitish), Home link Darajamni aniqlash.
- Viewport check (playwright-core 1.65.2 in /tmp/le-pw, demo build, cached chromium headless shell): 360x800, 390x844, 768x1024, 1280x800 x {login, welcome, placement intro, question, result, home, lesson} = 28 rows. Overflow 0, controls under 44 px 0 (after fixing the 22 px Home link), html lang uz, 3 px focus outline on every screen, 0 console errors.
- Gates at 341f8d9: tsc 0; npm test 572/572 (41 files); STRICT_CLIPS=1 572/572; validate:content 0 errors, 0 warnings.
- Phase 2 status: PASS. Pending (needs a human): Uzbek copy review.

### Phase 3 batch 1 (A1 days 1-7; commits 087883c, 9107bca)

- New first unit g1-a1-u0 "Hello! Birinchi hafta": 7 lessons (greetings; thank you/please/sorry, yes/no; My name is; I am / you are; he/she is; numbers 1-5; this/that with a/an). Each lesson has a formula card and 8-11 exercises.
- Trap-bank review by the agent (be-verb, a/an, agreement, answer keys among options): 2 defects fixed in g1-a1-0-4 (question "U qanday?" asked about a first-person answer, now "Ahvoli qanday?"; card for "fine" added before its listening item). Human Uzbek and English review: PENDING.
- Mastery fix: 1e-9 tolerance on the 80% unit threshold (exactly 80% averaged to 0.7999); first unit always open and units with a finished lesson stay open after the reorder. Tests read the first unit and lesson from content; the existing exact-80% test guards the rounding bug.
- Count change (validate:content): A1 units 4 -> 5, lessons 9 -> 16, unique headwords 109 -> 125, retrieval items 110 -> 176; reading 2, listening 2, speaking 3, writing 2 unchanged. Course totals: 48 lessons, 369 headwords, 589 retrieval items.
- Audio: 49 new Kokoro clips (FFMPEG_BIN=/usr/bin/ffmpeg npm run audio), all 49 decoded by ffprobe with duration above 0.1 s. 990 spoken texts / 990 manifest entries / 990 mp3 files, 0 missing, 0 orphan, 0 unreferenced, 0 zero-byte.
- Gates at 9107bca: tsc 0; npm test 614/614 (41 files); STRICT_CLIPS=1 614/614; validate:content 0 errors, 0 warnings.
- Phase 3 status: PARTIAL. Days 1-7 exist; A1 reading/listening/speaking/writing and vocabulary remain far below the section 5.2 ranges.


### Phase 3 batches 2-4 (commits 342b057, 9588235, e52d9d4)

Measured by `npm run validate:content` after each batch:

| Batch | Commit | A1 units | A1 lessons | A1 headwords | Reading | Listening | Speaking | Writing | Retrieval | Clips |
|---|---|---|---|---|---|---|---|---|---|---|
| days 1-7 | 9107bca | 5 | 16 | 125 | 2 | 2 | 3 | 2 | 176 | 990 |
| days 8-14 | 342b057 | 6 | 23 | 161 | 4 | 4 | 5 | 4 | 259 | 1084 |
| days 15-21 | 9588235 | 7 | 30 | 203 | 6 | 6 | 7 | 6 | 351 | 1189 |
| days 22-30 | e52d9d4 | 8 | 39 | 228 | 8 | 8 | 9 | 8 | 458 | 1254 |

- Gates on e52d9d4: tsc 0; npm test 752/752; STRICT_CLIPS=1 752/752; validate:content 0 errors, 0 warnings; audio 1254 texts / 1254 manifest / 1254 files, 0 missing, orphan, zero-byte or shared; every new clip decodes with ffprobe (94 + 105 + 67, 0 bad).
- e52d9d4 moves 14 everyday headwords from A2 to A1 (breakfast, dinner, drink, egg, get up, have, live, milk, read, rice, sleep, wash, water, write), each re-authored with an A1 example; 2 clips of the old A2 example texts were removed by the generator. A2 is now 13 lessons, 85 headwords.
- Each batch was applied by a script that refuses higher-level headwords, lessons outside 8-12 exercises, answers not in options, unknown references, reading quotes not in their paragraph and bad listening line indexes.
- Checkpoints: day 7 (g1-a1-0-7), day 14 (g1-a1-1-7), day 21 (g1-a1-2-7), day 30 (g1-a1-5-9).
- Not done: section 5.2 ranges (lessons 39/45-60, headwords 228/450-600, reading 8/20-25, listening 8/25-35, speaking 9/25-35, writing 8/20-25, retrieval 458/500+); pronunciation and alphabet drills; agreement and near-duplicate checks in the validator. Human linguistic review of every new A1 item: PENDING (agent review only).


### Phase 4 batch 5 and language QA (commits e997a4a, f73c9b6)

- e997a4a: validate:content and src/content/qa.test.ts check pronoun/verb agreement, answer keys among options and reused example sentences across all levels; six reused A1 examples rewritten.
- f73c9b6: week-5 unit g1-a1-u6, 11 lessons (months, seasons and weather, body, feeling sick, countries and languages, transport, clothes, can/can't, present continuous, short messages and forms, week-5 review); 58 words and 6 verbs; swim, run, ride moved from A2 (no A2 lesson used them).

| Measure (A1) | After f73c9b6 | Section 5.2 target | Met |
|---|---|---|---|
| Units | 9 | 10-14 | no |
| Lessons | 50 | 45-60 | yes |
| Unique headwords | 292 | 450-600 | no |
| Reading | 10 | 20-25 | no |
| Listening | 11 | 25-35 | no |
| Speaking | 12 | 25-35 | no |
| Writing | 10 | 20-25 | no |
| Retrieval items | 597 | 500+ | yes |

- Gates on f73c9b6: tsc 0; npm test 844/844 (42 files); STRICT_CLIPS=1 844/844; validate:content 0 errors, 0 warnings; language QA 1470 texts, 0 agreement, 0 answer-key, 0 reused examples; audio 1422 texts / 1422 manifest / 1422 files, 0 missing, orphan, zero-byte or shared; 162 new clips decode with ffprobe, 0 bad.
- A2 after the moves: 13 lessons, 82 headwords.
- Human linguistic review of all new A1 items: PENDING (agent review only).


### Integration gap: level skill items (commits 83b8951, 0979a41)

- Found: the reading, listening, speaking and writing arrays in src/content/levels/*.json are read only by src/screens/LevelExamScreen.tsx (via loadLevelContent), and that screen was never imported or routed. The A1 skill counts recorded for batches 1-5 were therefore authored and validated, but not reachable by learners until 83b8951.
- Fixed: 83b8951 adds the lazy `exam` route; 0979a41 adds the Uzbek Home link 'Daraja mashqlari' (the link claimed in 83b8951's message was not in that commit).
- Gates after 0979a41: tsc 0; npm test 844/844 (42 files); build 0 (LevelExamScreen is its own chunk).
- Still open (Phase 5-8): Home shows a grid of four equal 'IELTS 9.0 Studio' cards (conflicts with ROADMAP 2.3 one-button Home); Reading, Listening and Speaking screens use their own IELTS content files and show 'Band' scores to every learner, including A1 (conflicts with the IELTS lock below B2); no component test yet proves the exam route renders A1 items.

## Traceability matrix

Status per ROADMAP section 20: PASS (exit gate proven with evidence), PARTIAL (some code exists or some items done, gate not proven), BLOCKED (external dependency), NOT STARTED. "Exists" means code was found but not yet verified against the requirement.

### Section 14 phase checklists

| Req | Status | Files | Task | Test / evidence |
|---|---|---|---|---|
| P0 branch/status/HEAD/remotes recorded | PASS | PROGRESS.md | — | Repository state table |
| P0 main untouched | PASS | — | re-check at every commit | `git rev-parse main` = d5b5066 |
| P0 docs reconciled | PASS | PROGRESS.md | — | stale 1.1 and 1.7 claims noted above |
| P0 content inventory | PASS | scripts/content-inventory.ts | — | `npm run validate:content` exit 0 |
| P0 spoken/manifest/file inventory | PASS | scripts/content-inventory.ts | — | Audio inventory table |
| P0 typecheck/tests/strict/build rerun | PASS | — | — | Baseline gates table |
| P0 redacted secret scan | PASS | — | — | Secret scan table |
| P0 secrets not staged/tracked | PASS | .gitignore | — | `.env.local` untracked and ignored |
| P0 execution log | PASS | PROGRESS.md | — | this file |
| P1 regular past: -e, consonant+y, CVC doubling, irregular | PASS | src/content/inflect.ts, compile.ts | shared regularPast with CVC doubling and stressed-final list | inflect.test.ts; all 66 generated past forms listed and correct (f01bf69) |
| P1 regression test per spelling class | PASS | src/content/inflect.test.ts | tables for past, -s/-es, -ing, plural, doubling | 39 files 542 tests green after f01bf69 |
| P1 compiler and auto-inflection audit | PASS | compile.ts, lib/grammar.ts | compiler and Tenses lab both use inflect.ts; options.ts naive past kept on purpose as the "goed" distractor | generated forms dump (66 regular verbs) |
| P1 direct Supabase grants / single save path | PASS | harden.sql, 20261204000001_save_shape.sql | direct insert/update/delete revoked; le_save_progress only path | rls.sql deny cases pass |
| P1 payload limit and field bounds | PASS | harden.sql, public_auth.sql, save_shape.sql | 512 kB cap, display_name 1-80, track_id in (g1,g2), schema version 1-99 and learnerId required | 6 new rls.sql rejection cases (263aec7) |
| P1 RLS and DB test | PASS | supabase/tests/run-local.sh, rls.sql, ai_tickets.sql | run-local now runs every tests/*.sql; migrations applied twice | run-local.sh exit 0, both files pass |
| P1 AI endpoint auth/validation/rate limit | PASS | api/_lib/{tutorHandler,handler,speakingHandler,rateLimit}.ts | bearer auth, body/message bounds, per-user + global daily cap | api tests 54/54 (5b46d4e) |
| P1 allowance refund semantics | PASS | rateLimit.ts, 20261204000000_ai_tickets.sql | ticket release with learner token, legacy service-role fallback; no charge on 401/400/413/503 unconfigured | allowance.test.ts: refund without service key, timeout 504 + refund, key never in body |
| P1 .env.local untracked, scan clean | PASS | — | — | Secret scan table |
| P2 "0 dan boshlayman" first-class | PASS | src/screens/WelcomeChoice.tsx, src/lib/onboarding.ts | one-tap Noldan boshlayman, persisted choice | onboarding.test.tsx (add8624) |
| P2 A1 anchors first | PASS | src/content/placementTest.ts, src/lib/placement.ts | stage A anchors, stage B basics, bands open in order | placement.test.ts "no C1/C2 before stage A" (ddca9c0) |
| P2 "Bilmayman" and skip | PASS | src/screens/PlacementScreen.tsx | neutral buttons, counted as not correct | placement.test.ts skip/bilmayman/timeout cases |
| P2 conservative placement, Uzbek explanation | PASS | src/lib/placement.ts, PlacementScreen.tsx | mixed evidence starts lower; Uzbek rationale per missed item | placement.test.ts mixed-evidence and boundary cases |
| P2 onboarding flow tests | PASS | src/screens/onboarding.test.tsx, /tmp/le-pw/check.mjs | component tests plus 4-viewport check | 6 onboarding tests; viewport 28 rows, overflow 0, under-44px 0 (341f8d9) |
| P2 skip leads to A1 first lesson | PASS | WelcomeChoice.tsx, placement.ts | Noldan and failed anchors both give A1 lesson 1 | onboarding.test.tsx, placement.test.ts |
| P3 days 1–7 content, outcomes, 70–100 items, dialog/audio/reading/retrieval, checkpoint, QA | NOT STARTED | src/content/levels/a1.json | author in batches | — |
| P4 days 8–14, 15–21, 22–30 | NOT STARTED | a1.json | — | — |
| P4 45–60 lessons in 10–14 units | NOT STARTED | a1.json | measured 9 lessons, 4 units | validate:content |
| P4 450–600 A1 vocabulary | NOT STARTED | a1.json | measured 109 | validate:content |
| P4 20–25 reading, 25–35 listening | NOT STARTED | a1.json | measured 2 / 2 | validate:content |
| P4 25–35 speaking, 20–25 writing | NOT STARTED | a1.json | measured 3 / 2 | validate:content |
| P4 unit checks + final A1 assessment | NOT STARTED | a1.json exam | measured 8 exam questions | — |
| P4 per-batch content/audio QA | NOT STARTED | — | — | — |
| P5 Home CTA bound to guided day | PARTIAL | src/lib/guidedDay.ts, src/screens/LearnerHome.tsx, GuidedDayScreen.tsx | verify one CTA, 3 states | guidedDay.test.ts exists |
| P5 exact resume | PARTIAL | guidedDay.ts | versioned state, reload test | — |
| P5 five-skill session within 8–15 min | PARTIAL | guidedDay.ts | rotation | — |
| P5 A1-friendly formative mastery | PARTIAL | src/lib/mastery.ts | split formative/unit mastery | mastery.test.ts exists |
| P5 repeated retrieval of foundational patterns | NOT STARTED | src/lib/srs.ts | — | — |
| P5 missed-day no-debt | NOT STARTED | — | — | — |
| P5 daily report concrete | PARTIAL | src/screens/DailyReportScreen.tsx | report real learned items | — |
| P5 timezone/day boundary test | NOT STARTED | src/lib/dates.ts | — | — |
| P6 spoken text inventory | PARTIAL | scripts/content-inventory.ts | add per-source machine-readable audit | Audio table |
| P6 grammar audit of all levels and transforms | NOT STARTED | — | — | — |
| P6 source fix then generation | NOT STARTED | tools/tts | — | — |
| P6 clip key / manifest integrity | PARTIAL | validate:content | add hash-collision check before write | 0 shared clip files |
| P6 missing/changed clips generated | PASS (coverage) | public/audio/tts | rerun after every content batch | 0 missing |
| P6 ffmpeg/ffprobe validation | NOT STARTED | — | decode every MP3 | — |
| P6 human listening sample | BLOCKED | — | needs a human listener | — |
| P6 strict clip coverage | PASS (current tree) | src/content/lab.test.ts | rerun per batch | STRICT_CLIPS=1 519/519 |
| P6 browser playback and fallback | NOT STARTED | — | — | — |
| P7 A1 one sentence | PARTIAL | src/lib/writing.ts, writingTasks.ts | verify against 8.4 | writing.test.ts |
| P7 A2/B1 connected writing | PARTIAL | writingTasks.ts | — | — |
| P7 IELTS after B2 | PARTIAL | writing.ts unlock rules | verify gating | — |
| P7 offline checker limit stated | PARTIAL | writingCheck.ts | verify UI notice | — |
| P7 flexible alternatives | PARTIAL | writingCheck.ts `requiredAnyOf` | test false negatives | — |
| P7 draft persistence, version compare, mobile, offline | PARTIAL | WritingScreen.tsx | tests at 360 px | — |
| P8 supportive coach copy | PARTIAL | src/lib/coach.ts | tone audit + banned-word test | coach.test.ts |
| P8 deterministic A1/A2 explanations | NOT STARTED | src/lib/tutorClient.ts | local fallback module | — |
| P8 fallback without provider key | PARTIAL | tutorClient.ts, TutorScreen.tsx | per-state UI | tutor.test.tsx |
| P8 server-only credentials, validation | PARTIAL | api/_lib/tutorHandler.ts | audit | api/__tests__/tutor.test.ts |
| P8 limit/timeout/retry/refund/outage tests | NOT STARTED | — | — | — |
| P8 AI cannot change level passing | NOT STARTED | — | static + unit test | — |
| P8 level-specific concise answers | NOT STARTED | tutorHandler.ts prompt | — | — |
| P9 A2 55–70 lessons, B1 65–85 lessons, cumulative vocab, mixed assessment, QA | NOT STARTED | a2.json, b1.json | measured 13 / 6 lessons | validate:content |
| P10 B2 75–95, C1/C2 80–110 each, long texts, rubrics, IELTS progression, advanced grammar | NOT STARTED | b2/c1/c2.json | measured 5 / 5 / 3 lessons | validate:content |
| P10 external CEFR review | BLOCKED | — | external reviewer needed | — |
| P11 deploy target and CI | PARTIAL | .github/workflows/ci.yml, deploy.yml, vercel.json | verify gates | — |
| P11 PR quality gates | PARTIAL | ci.yml | add validate:content, DB tests | — |
| P11 security headers / CSP | PARTIAL | vercel.json | header test | — |
| P11 RLS/migration retest | PARTIAL | supabase/tests | final rerun | run-local.sh exit 0 |
| P11 initial bundle / lazy loading | PARTIAL | src/routes.tsx, vite.config.ts | verify | no chunk > 500 kB |
| P11 accessibility/viewport QA | NOT STARTED | — | 4 viewports | — |
| P11 final secret scan | NOT STARTED | — | rerun at release | — |
| P11 full diff review | NOT STARTED | — | `git diff d5b5066..HEAD --stat` | — |
| P11 release report | NOT STARTED | FINAL_REPORT.md | — | — |
| P11 owner approval for merge/push/deploy | BLOCKED | — | owner decision | — |

### Acceptance lists

| Section | Requirement | Status |
|---|---|---|
| 3.2 | zero learner reaches lesson in <= 2 taps after Welcome | PASS (onboarding.test.tsx, 1 tap) |
| 3.2 | navigation without English | PARTIAL (7c382ff Uzbek chrome + regression test; human Uzbek review pending) |
| 3.2 | skip placement, start A1 | PASS (onboarding.test.tsx) |
| 3.2 | reload/close keeps progress | PARTIAL (local-first sync exists) |
| 3.2 | returning user sees Continue | PASS (onboarding.test.tsx "Davom ettirish") |
| 3.2 | mobile and desktop flow tests | PASS (Welcome, placement intro/question/result, Home, lesson at 360/390/768/1280: overflow 0, under-44px 0, focus visible; 341f8d9) |
| 4.4 | anchors understood without English | PASS (Uzbek instruction on every stage A/B item, placementTest.ts) |
| 4.4 | no C1/C2 before A1 stage | PASS (placement.test.ts) |
| 4.4 | failing anchors gives A1 | PASS (placement.test.ts) |
| 4.4 | "Bilmayman" not shamed | PASS (neutral copy, no penalty; placement.test.ts) |
| 4.4 | only A1 correct is not B2 | PASS (placement.test.ts) |
| 4.4 | skip, timeout, empty, boundaries tested | PASS (placement.test.ts, 15 cases) |
| 7.2 | three CTA states, exact resume, no double completion, route fallback, no generic path | PARTIAL |
| 7.3 | versioned state, learner/day/plan, cloud merge, outbox, cross-tab tests | PARTIAL |
| 7.4 | formative vs unit mastery, repeated retrieval, targeted review | PARTIAL |
| 7.5 | SRS ladder, error category, mode rotation, guess flag, cap 15, overdue pool | PARTIAL (fixed box ladder exists) |
| 7.6 | missed day: no debt, 3–5 reviews + 1 lesson, no guilt, diagnostic | NOT STARTED |
| 7.7 | guided day test list | PARTIAL |
| 8.4 | A1 writing: no timer, no paragraph min, one sentence, tiles/starters, Uzbek gloss, alternatives, 1–3 corrections, offline draft | PARTIAL |
| 10.6 | tutor: no key ok, bounded answer, invalid payload stopped, unauthorized blocked, limit/refund/timeout/outage, no progress change, short A1 answer | PARTIAL |
| 11.2 | own progress only, one save path, size limits, bounds, enum/schema, service role server-only, least privilege, RLS tests, safe errors, headers/CSP test | PARTIAL |
| 12 | lazy loading, bundle, Kokoro not shipped, focus, labels, contrast, colour + word, reduced motion, targets, transcript fallback, 4 viewports | PARTIAL |
| 18 | definition of done | applied per phase |

## Earlier history (from the branch merge, not re-measured)

- Levels, coach Phase 1 activity tracking, Writing Path merged into this branch before d5b5066.

## Phase 2 - earlier PARTIAL record (superseded: Phase 2 PASS, see Phase 2 closure above)

Commits: ddca9c0 (staged placement), add8624 (Uzbek first-run choice), 88ce589 (Uzbek login, html lang uz), 7c382ff (Uzbek navigation and lesson chrome, English-label regression test, explicit B1 re-entry for "do").

Done, with evidence:
- Placement bank v2: stage A has 5 A1 anchors and stage B has 5 A1/A2 basics, all with Uzbek instructions. Stage C has bands A2-C2 (13 items, at least 2 per band). Bands open one at a time and the test stops at the first band that fails.
- Scoring is a pure function (src/lib/placement.ts). Bilmayman, skip and timeout count as not correct, never as a penalty. Failed anchors give A1 from zero; only A1 correct never reaches B2; mixed evidence starts lower. 15 tests in src/lib/placement.test.ts.
- Result screen: 'Tavsiya etilgan boshlang`ich daraja', stated as not an official CEFR/IELTS score; keeps 'Noldan boshlayman'; grants no mastery. Local record: version, recommendation, time and answers only (src/lib/placementStore.ts).
- First-run choice (src/screens/WelcomeChoice.tsx, src/lib/onboarding.ts): Noldan boshlayman opens lesson 1 in one tap; the choice persists, so a reload or returning visit lands on Home with 'Davom ettirish'.
- Uzbek login/signup, tab bar, streak chip, Home, finish, lesson, review and session chrome; html lang uz. Regression test fails on English-only functional labels on the A1 Home and tab bar.
- validate:content supports explicit re-entries; B1 "do" (main verb qilmoq) is declared as a re-entry of A2 "do" (question helper): 0 warnings.
- Visual audit of the built login screen: 1280x800 and 390x844, 0 to fix, no sideways scroll, 0 controls under 44 px.

Open in Phase 2:
- Optional audio anchor item in stage A.
- Viewport check of Welcome, placement, result, Home and lesson at 360x800, 390x844, 768x1024, 1280x800.
- Human Uzbek linguistic review of the new copy: pending (needs a human).

## Re-baseline (feat/complete @ 7c382ff, after VPS reconnect)

| Gate | Exit | Result |
|---|---|---|
| npx tsc -b | 0 | no errors |
| npm test | 0 | 41 files, 570/570 |
| STRICT_CLIPS=1 npm test | 0 | 570/570, 0 missing clips |
| npm run validate:content | 0 | 0 errors, 0 warnings |
| npm run build | 0 | no chunk over 500 kB |
| bash supabase/tests/run-local.sh | 0 | rls.sql and ai_tickets.sql pass |

main = d5b5066 (unchanged).

## Remaining

- Phase 2: audio anchor, 4-viewport check, human Uzbek review.
- Phases 3-4: A1 course to the section 5.2 targets (measured 9 lessons, 109 headwords).
- Phase 5: guided day, single Home button, mastery, SRS, missed day, daily report.
- Phase 6: audio audit with ffprobe decode check.
- Phase 7: writing.
- Phase 8: tutor and coach reliability.
- Phases 9-10: A2-C2 and IELTS batches.
- Phase 11: release hardening and FINAL_REPORT.md.

## Phase 5 - Home one button and IELTS lock (partial, at e74cabd)

Commits: 575b373, f0a9c93, 87fcf08, d47400d, e74cabd.

- Home (src/screens/LearnerHome.tsx): the four IELTS cards are removed. One primary button bound to the guided-day plan has three states: Bugungi darsni boshlash, Davom ettirish, Bugungi dars bajarildi (links to the report). It shows one progress line, and the extras (placement, level exercises, review, writing) are collapsed in a details block. Test: src/screens/homeCta.test.tsx (3 states, exactly one primary button each).
- IELTS lock (src/lib/ieltsGate.ts, src/components/IeltsGate.tsx, src/routes.tsx): Reading, Listening and Speaking IELTS screens show an Uzbek lock notice below B2, with no band figure. Tests: src/lib/ieltsGate.test.ts, src/screens/ieltsGate.test.tsx. The Writing screen is not gated yet; this is Phase 7.
- Level bug fixed: unit levels such as 'A1 · IELTS 3.5' never parsed, so every learner was treated as A1.
- Guided day: below B2, the listening, reading and speaking steps route to the level exercises (/exam). A today route was added. The emoji label was removed.
- Gates at e74cabd: tsc 0; npm test  Tests 855 passed (855); STRICT_CLIPS  Tests 855 passed (855); validate:content 0 errors and 0 warnings; build 0; DB tests 0.
- Still open in Phase 5: versioned guided-day state with migration, cross-tab sync, the formative versus unit mastery split, SRS mode rotation and a bilmayman flag, the missed-day diagnostic, and a daily report built from learned items.
- ROADMAP.md has an uncommitted owner edit (section 22, Speaking Studio, 122 lines, 07:33). It is not staged by the agent; its rows will be added to the matrix once the owner commits or confirms it.

## Sections 22-24 gap matrix (baseline 8d4d627)

Gates at 8d4d627: tsc 0; npm test 865/865 (48 files); STRICT_CLIPS=1 865/865; validate:content 0 errors 0 warnings; build 0; supabase/tests/run-local.sh 0 (rls.sql, ai_tickets.sql).

Marks: EXISTS / PARTIAL / MISSING / N/A, from code read at 8d4d627. One row per subsection; checkbox count in brackets. Per-checkbox rows are added as each slice lands.

| Section [boxes] | Mark | Evidence in code | Remaining work | Verification |
|---|---|---|---|---|
| 22.1 STT architecture [9] | MISSING | SpeakingScreen.tsx uses browser SpeechRecognition only; api/_lib has no stt/ module | SpeechToText interface, Whisper adapter, server limits, typed result, text-only fallback | unit tests with provider mocked |
| 22.2 Learner UX [10] | PARTIAL | transcript box and feedback card exist; no consent, no MediaRecorder record/stop/playback | consent screen, mic error states, record bar, correction provenance, 4-part feedback | component tests with fake MediaStream |
| 22.3 Speaking curriculum A1-C2 [11] | PARTIAL | speakingPrompts.ts covers IELTS Parts 1-3; level json speaking items A1 12, A2-C2 3 each | task schema and bank per level and task type | validate:content task checks |
| 22.4 Feedback and scoring [10] | PARTIAL | criteria fluency/lexical/grammar/pronunciation scored from transcript; Band 9.0 labels | not-assessed for pronunciation/fluency, low-confidence no-number path, versioned rubric | rubric stability test, no-band grep |
| 22.5 Pronunciation link [5] | MISSING | no minimal pairs or stress drills | pronunciation drills, reference vs own playback | tests |
| 22.6 Progress and review [6] | MISSING | no persisted speaking attempts | attempt schema, progress summary, SRS link | unit tests |
| 22.7 Privacy and data lifecycle [6] | MISSING | no consent or retention code | consent, no audio storage by default, history delete | security tests |
| 22.8 Quality and observability [7] | MISSING | none | limits, idempotency, aggregate metrics | tests; device matrix BLOCKED (human) |
| 22.9 Test matrix [10] | MISSING | api/__tests__/speaking-feedback.test.ts covers text feedback only | full matrix; WER corpus and human review BLOCKED | |
| 22.10 Order [8] | MISSING | | steps 1-3 next; usability test, expert review, pronunciation validation BLOCKED | |
| 23.1 Unified curriculum [6] | PARTIAL | lessons per unit with formula cards; no skill map or spiral links | curriculum map | test |
| 23.2 Grammar Studio [7] | PARTIAL | Tenses lab (grammar.ts), inflect.ts | reference V1/V2/V3, distractor reasons | tests |
| 23.3 Vocabulary Studio [8] | PARTIAL | Words screen, SRS ladder | metadata, personal notebook, search | tests |
| 23.4 Reading Lab [7] | PARTIAL | ReadingScreen IELTS passages; level reading in exam route | evidence marking, lookup, A1-B1 texts | tests |
| 23.5 Listening Lab [7] | PARTIAL | ListeningScreen, transcript toggle | hidden-first transcript, segment replay, licence field | tests |
| 23.6 Writing Studio [7] | PARTIAL | writing.ts versions, writingCheck.ts OFFLINE_CANNOT_CHECK_UZ, stage gating | process steps, 6-way feedback, IELTS exam-mode lock below B2, remove Band 9.0 rewrite label | tests |
| 23.7 Pronunciation [5] | MISSING | no drills | A1 drills (also Phase 4) | tests; human audio QA BLOCKED |
| 23.8 Practical English [5] | MISSING | | dialogues with choice fallback | tests |
| 23.9 Toolkit [6] | MISSING | no search, bookmarks or notes | toolkit search, bookmarks | tests |
| 23.10 Adaptive plan [7] | PARTIAL | guidedDay plan, placement recommendation | per-skill profile, editable plan with reasons | tests |
| 23.11 Assessment [7] | PARTIAL | placement, level exam (gradeLevelExam 80%) | versioned bank, assessment types, dashboard | tests |
| 23.12 Content ops [8] | PARTIAL | validate:content, qa.ts agreement/answer-key/reuse checks | pipeline status fields; C1/C2 human review BLOCKED | |
| 23.13 Accessibility [6] | PARTIAL | 28-row viewport sweep, lang uz, focus rings | remaining screens | Playwright sweep |
| 23.14 Reliability and account data [6] | PARTIAL | versioned outbox sync, guided state v2 | export/delete, empty/error/offline states | tests |
| 23.15 Analytics [5] | MISSING | no analytics events | privacy-safe event schema, no-raw-data test | tests |
| 23.16 Release gate [8] | PARTIAL | this matrix | keep per-slice evidence | |
| 24.1-24.10 IELTS/C2 track [~70] | PARTIAL | IELTS screens gated at B2 (575b373); content carries 'Band x-y' range labels; no exam simulator, readiness report or calibration | track, exam mode, honest results; examiner calibration and pilot BLOCKED | banned-claims grep, exam-mode tests |

Level counts (validate:content at 8d4d627), lessons against section 6 targets: A1 50 (45-60), A2 13 (55-70), B1 6 (65-85), B2 5 (75-95), C1 5 (80-110), C2 3 (80-110).

CI (ci.yml) runs tsc, npm test, build, bundle secret grep and DB tests; it does not run STRICT_CLIPS or validate:content. vercel.json already sets a CSP with connect-src limited to self and *.supabase.co.

### Phase 4 - A1 batches 6-7 and skill items (commits 86c878c, 7de2930, 9c00dee, 410a500, 8f5428d)

| Measure | Before (f73c9b6) | Now (8f5428d) | Target | Met |
|---|---:|---:|---|---|
| Units | 9 | 11 | 10-14 | yes |
| Lessons | 50 | 59 | 45-60 | yes |
| Unique headwords | 292 | 370 | 450-600 | no |
| Reading | 10 | 20 | 20-25 | yes |
| Listening | 11 | 25 | 25-35 | yes |
| Speaking | 12 | 25 | 25-35 | yes |
| Writing | 10 | 20 | 20-25 | yes |
| Retrieval items | 597 | 767 | 500+ | yes |
| Pronunciation/alphabet drills | 0 | 0 | 10-15 | no |

- Defects caught and fixed, not loosened: a 2-step writing outline (a1-w11), four reused titles (My Week, My Hobby, At the Doctor, a can/can't prompt), one agreement false positive reworded (a1-s25).
- Listening gap found and fixed in 8f5428d: level dialogue lines had no audio (2 of 169 lines). Now every line at every level has a clip, with per-line play buttons; the transcript is hidden until answers are checked.
- Gates at 8f5428d: tsc 0; npm test 919/919; STRICT_CLIPS=1 919/919; validate:content 0 errors, 0 warnings, Language QA 1827 texts with 0 agreement, 0 answer-key and 0 reused-example errors; 1772 clips, 0 missing, 0 unlisted; 165 new clips decoded by ffprobe.
- Headwords: one lesson fits under the 60-lesson cap, so 450 cannot be reached by lessons without words no lesson practises. Left honestly short.
- Human linguistic review of A1: PENDING.
- Phase 4: PARTIAL (headwords and drills open).

## Batch 0 - baseline and traceability (2026-12-02)

- Committed the in-progress A1 pronunciation batch as 45d484c: 12 drills (minimal pairs, letter names, word stress, silent letters), Talaffuz tab, 15 Kokoro clips. All 15 new mp3 decode (ffprobe, 0.39-1.07 s) and are listed in manifest.json.
- Gates at 45d484c: `npx tsc -b` 0; `npm test` 920/920 (49 files); `STRICT_CLIPS=1 npm test` 920/920; `npm run validate:content` 0 errors, 0 warnings; `npm run build` 0 (largest chunk 295.87 kB).
- Audio: 1787 spoken texts, 1787 manifest entries, 1787 mp3; missing 0, orphan 0, zero-byte 0, shared 0.
- A1 measured: 11 units, 59 lessons, 370 unique headwords, reading 20, listening 25, speaking 25, writing 20, retrieval 767, pronunciation drills 12.
- Created docs/TRACEABILITY.md: one row per roadmap checklist item, seeded from the tree, reconciled with the gap matrix above.
- main unchanged at d5b5066. Remaining Phase 4 gaps: headwords 370/450, unit checks and final integrated A1 assessment.

## Batch 1a - A1 vocabulary to 450 taught headwords (2026-12-03)

- 80 new practised A1 headwords added to topic-matched existing lessons (no new lessons; no lesson over 12 exercises or 12 new items). Each has an Uzbek gloss, an original A1 example and one exercise; modes rotate pick/listen/card. Where a lesson had no exercise room, a flashcard of a word practised elsewhere was replaced. Existing headwords (any level) and reused examples were skipped by the script.
- validate:content: A1 taught headwords 450/450-600 (taught = introduced in newItems and practised by id or in a sentence exercise). A1 targets are now enforced (ENFORCED_LEVELS = A1).
- Audio: 160 new Kokoro clips (FFMPEG_BIN=/usr/bin/ffmpeg n9.0.2, because npm blocked the ffmpeg-static postinstall). 1947 spoken texts = 1947 manifest entries = 1947 mp3; missing 0, orphan 0, zero-byte 0.
- Gates: tsc -b 0; npm test 920/920; STRICT_CLIPS=1 920/920; validate:content 0 errors 0 warnings; build 0; no secret patterns in dist.
- Human linguistic review of the new words: PENDING.
- Remaining Phase 4: 4-6 unit checks and the final integrated A1 assessment.

## Batch 1b - A1 unit checks and final assessment; Phase 4 technical close (2026-12-03)

- Commit 9d6aa1f: LevelCheckpoint schema (levelSchema.ts), Language QA coverage of checkpoint prompts and answer keys (qa.ts), 4 A1 unit checks (days 7/14/21/28) and a final integrated A1 assessment (day 30), 32 questions with Uzbek explanations, Tekshiruvlar tab in LevelExamScreen via src/components/CheckpointPanel.tsx.
- Tests added: src/content/levels/a1Checkpoints.test.ts (3), src/components/CheckpointPanel.test.tsx (4).
- Gates at 9d6aa1f: tsc -b 0; npm test 927/927 (51 files); STRICT_CLIPS=1 927/927; validate:content 0 errors 0 warnings; build 0; dist secret pattern hits 0.
- A1 measured: 59 lessons, 450 taught headwords, reading 20, listening 25, speaking 25, writing 20, pronunciation drills 12, checkpoints 5. A1 section 6 targets enforced.
- Phase 4 status: PASS (technical). Human linguistic review: PENDING.

## Phase 5 - review planning (2026-12-03)

- f3bf2c3: src/lib/reviewPlan.ts (Bilmayman without penalty, overdue and error-weighted cap of 15, return plan with top-up, 7+ day diagnostic, two-day 80% mastery, local time-zone day key), 8 tests.
- reviewExercisesFor now orders reviews with prioritizedReviews.
- Gates: Tests 935 passed (935); STRICT_CLIPS Tests 935 passed (935); validate:content 0 errors; build 0; dist secret hits 0.
- Still open in Phase 5: Bilmayman button in ReviewSession, return plan on Home, report-from-records test. Phases 6-11 and sections 22-24 not started.

## Content-to-DB migration - baseline (2026-12-03)

- Rollback tag pre-content-db at 1c5f79f.
- Baseline: tsc 0; npm test 943/943; STRICT_CLIPS 943/943; validate:content 0 errors 0 warnings; build 0, largest chunk 311.05 kB; 1947 clips; 16192 source lines.
- Inventory: docs/content-db/INVENTORY.md.

## Content DB - production seed and parity (2026-12-03)

- Applied to production via linked Supabase CLI (`supabase db push --linked`): 20261204000000_ai_tickets, 20261204000001_save_shape, 20261205000000_content_schema. Remote migration list now equals local (7/7). No learner rows changed.
- Seeded content release 1 in one transaction (`supabase db query --linked -f`), content tables only (0 references to le_progress, le_profiles, le_ai_* or auth).
- Production row counts: current release 1, levels 6, units 29, lessons 91, exercises 994, bank items 165. le_progress rows untouched (2).
- RLS: anon le_content_manifest returns 200 (version 1, 6 levels, 13 banks); anon insert into le_content_release returns 401.
- Parity: `scripts/content-parity.ts` now also runs through the public REST API with the anon key. Production 20/20 identical; local run-local.sh 20/20 identical, all RLS assertions passed.
- The deployed app still reads the bundled JSON; learners see no change yet.

## Release state before main push (2026-12-03)

Commits on feat/complete not yet on main (origin/main 1c5f79f):

- c28ba2f feat(ui): svg pictures and icons
- 5aa19bf feat(pictures): svg icon sprite and emoji picture map
- 9e7e1d3 feat(writing): deterministic rule engine and AI removal inventory
- 0c8b8d7 feat(content-db): remove bundled content; app reads the content release
- ee2270b test(content-db): clip keys from the content release match the audio manifest
- 2728b26 feat(content-db): tests, seed and content checks read the pulled snapshot
- b4a6d63 feat(content-db): compile, level loader and spoken texts read from the content store
- 6c21f6a feat(content-db): reading, listening, writing, speaking, lab and tenses banks read from the content store
- e87a19d feat(content-db): placement bank reads from the content store
- b15f1eb feat(content-db): frozen parity baseline and one track per release
- f9c2b3c feat(content-db): content:pull snapshot and test loader
- 627b4be feat(content-db): load the content release before importing screens
- da1cb01 feat(content-db): cached content repository
- c1abc53 feat(content-db): parity check through the anon REST API; production seeded
- 95d4aa8 feat(content-db): seed and parity cover course-wide banks
- ccf9241 feat(content-db): content schema with RLS, read RPCs, seed and parity check
- bacaf76 docs(content-db): inventory of content sources, consumers and baseline

Gates at c28ba2f: content:pull release 1 (6 levels, 29 units, 13 banks); npx tsc -b 0; npm test 1023/1023 (58 files); STRICT_CLIPS=1 npm test 1023/1023; validate:content 0 errors 0 warnings; npm run build 0; run-local.sh RLS assertions passed, content parity 20/20; dist secret grep 0.

Open items (not done, not claimed):

- Content release 2 without emoji is not seeded; live pictures still use the legacy emoji branch in Picture.tsx.
- src/test/noEmoji.test.ts guard does not exist yet.
- AI removal is not finished: api/ai endpoints and AI clients are still present and consistent; le_ai_* drop migration, OLLAMA_API_KEY removal, speaking without ASR and the Yordam screen are still to do. Writing engine exists (9e7e1d3) but is not wired into WritingScreen.
- Human linguistic review, audio listening QA and expert calibration remain PENDING.

## Writing feedback fix and AI removal (2026-12-03)

- Cause: the writing 'Get feedback' button still posted to /api/ai/writing-feedback, which answered 401; the rule engine from 9e7e1d3 was not wired to the screen.
- 9ba3902: the writing check (Tekshirish) runs checkWriting locally: strengths, 1-3 fixes with Uzbek reasons, level criteria, corrected version, no score, no network.
- 702d5a1: speaking records on the device only (MediaRecorder), no speech recognition, typed answer checked by the same engine.
- e6be242: removed api/, aiClient, tutorClient, TutorScreen (no route), the speaking network client, tsconfig.api.json, the vercel functions block and OLLAMA env names. Old saved writing state still loads.
- Gates at e6be242: tsc 0; tests 955/955 on committed code (the working tree count of 956 included uncommitted files; tests left with the deleted AI code); STRICT_CLIPS 955/955; validate:content 0 errors; build 0; dist secrets 0; dist /api/ai 0; run-local.sh RLS passed, parity 20/20.
- Still open: le_ai_* tables (separate backed-up migration), OLLAMA_API_KEY in Vercel env, content release 2 without emoji, noEmoji guard, Yordam screen.

## Speech, ghosts and release 2 (2026-12-04)

State measured before release:
- main and origin/main at 4993f6d; feat/complete 17 commits ahead, 0 behind (fast-forward possible).
- Migrations local and remote equal through 20261208000000 (asr_usage applied to production; progress rows unchanged at 2).
- Vercel env names: SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY. OLLAMA_API_KEY removed. GROQ_API_KEY absent.
- Production content release 2: SVG icons only, 0 emoji, parity 20/20; release 1 kept for rollback.

Commits: 7952c6c owner guided-day work; 19f9f66 and 6ecb05b ghosts; c6077fc drop le_ai_* (backup in LearnEnglish-backups, chmod 600); 0b0cadb release 2 and noEmoji guard; 5a1d3eb ASR quotas; 4123a97 /api/speech/transcribe (Groq whisper-large-v3-turbo, language en, temperature 0, no prompt); e362654 word alignment and Uzbek tips; 98e8f1e and 089d2a5 speaking upload after consent.

Ghosts: knip reports 0 unused files and 0 unlisted dependencies. 37 unused exports and 18 unused types remain; they are constants and helpers kept for tests or readability, not broken code, and are left on purpose. isWritingFeedback stays private because normalizeWriting reads old saved history.

Whisper limits: Groq free plan 2000 requests and 28800 audio seconds per day. App caps: 30 requests and 600 s per learner, 1000 requests and 25000 s per Tashkent day, 6000 s per hour. Provider errors refund the request.

Status:
- Whisper transcription: BLOCKED (GROQ_API_KEY missing; owner runs `vercel env add GROQ_API_KEY production` with a free key from console.groq.com). Without it the endpoint returns 503 not_configured and Speaking stays on-device.
- Speaking screen visual check at 360/390/768/1280 px: NOT RUN (screen is behind the B2 gate; needs a B2 test learner).
- Phase 4 minimal-pair drills not yet wired to Whisper: NOT STARTED.
- Human linguistic, audio and expert reviews: PENDING.

## Live Whisper verification (2026-12-04)

- GROQ_API_KEY was missing from the Vercel project learn-english (team mrdev1) in every environment; added to Production without printing it (Groq /models answered 200), then production redeployed: learn-english-dflsjm3bk-mrdev1.vercel.app, Ready, aliased to learn-english-uz.vercel.app.
- Live probe with a throwaway signed-in user and a Kokoro clip ('he is a very reliable colleague', 16 kHz WAV, 1.85 s): two POSTs to /api/speech/transcribe returned 200 (2.5 s and 2.0 s), text 'He is a very reliable colleague.', 6 words with timestamps, 6/6 target words heard, remainingToday 29 then 28. Unauthenticated POST returns 401. Test user and its quota rows deleted.
- A first probe attempt printed the throwaway user's refresh token in a log; the user was deleted at once, which invalidates it.
- Whisper status: PASS (pipeline). Limits: Groq free 2000 requests/day, 28800 audio s/day; app caps 1000/day global, 30 requests and 600 s per learner.
- Still open: clean TTS audio proves the pipeline, not scoring accuracy on real learner speech; headless fake-microphone UI check of Speaking not run; pronunciation drills not wired to Whisper; human linguistic and audio review PENDING.
