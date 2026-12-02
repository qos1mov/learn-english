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
| P2 "0 dan boshlayman" first-class | NOT STARTED | src/screens/PlacementScreen.tsx, Home | build Welcome + start-point screen | — |
| P2 A1 anchors first | NOT STARTED | src/content/placementTest.ts, src/lib/placement.ts | staged adaptive test | — |
| P2 "Bilmayman" and skip | NOT STARTED | placement screen | — | — |
| P2 conservative placement, Uzbek explanation | NOT STARTED | src/lib/placement.ts | — | — |
| P2 onboarding flow tests | NOT STARTED | — | component tests | — |
| P2 skip leads to A1 first lesson | NOT STARTED | — | — | — |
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
| 3.2 | zero learner reaches lesson in <= 2 taps after Welcome | NOT STARTED |
| 3.2 | navigation without English | NOT STARTED |
| 3.2 | skip placement, start A1 | NOT STARTED |
| 3.2 | reload/close keeps progress | PARTIAL (local-first sync exists) |
| 3.2 | returning user sees Continue | NOT STARTED |
| 3.2 | mobile and desktop flow tests | NOT STARTED |
| 4.4 | anchors understood without English | NOT STARTED |
| 4.4 | no C1/C2 before A1 stage | NOT STARTED (current test opens with an A2 item, ROADMAP 1.3) |
| 4.4 | failing anchors gives A1 | NOT STARTED |
| 4.4 | "Bilmayman" not shamed | NOT STARTED |
| 4.4 | only A1 correct is not B2 | NOT STARTED |
| 4.4 | skip, timeout, empty, boundaries tested | NOT STARTED |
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

## Phase 2 - zero-level onboarding and A1-first placement: PARTIAL (2026-12-02)

Commits: ddca9c0 (staged placement), add8624 (Uzbek first-run choice), 88ce589 (Uzbek login, html lang uz).

Done, with evidence:
- Placement bank v2: stage A has 5 A1 anchors and stage B has 5 A1/A2 basics, all with Uzbek instructions. Stage C has bands A2-C2 (13 items, at least 2 per band). Bands open one at a time and the test stops at the first band that fails.
- Scoring is a pure function (src/lib/placement.ts). Bilmayman, skip and timeout count as not correct, never as a penalty. Failed anchors give A1 from zero; only A1 correct never reaches B2; mixed evidence starts lower. 15 tests in src/lib/placement.test.ts replace the old tests, which asserted the A2 floor the roadmap removes.
- Result screen: 'Tavsiya etilgan boshlang`ich daraja', stated as not an official CEFR/IELTS score. It keeps 'Noldan boshlayman' and grants no mastery. Local record: version, recommendation, time and answers only (src/lib/placementStore.ts).
- First-run choice for new learners (src/screens/WelcomeChoice.tsx, src/lib/onboarding.ts): Noldan boshlayman opens lesson 1 in one tap. The choice persists, so a reload or a returning visit lands on Home with Continue. 3 tests in src/screens/onboarding.test.tsx.
- Login/signup copy is in Uzbek; html lang is uz.

Checks on 88ce589:
- tsc exit 0
- npm test 569/569 (41 files)
- STRICT_CLIPS=1 npm test 569/569
- validate:content 0 errors
- build exit 0
- supabase DB tests exit 0 (rls.sql, ai_tickets.sql)

Open in Phase 2:
- Optional audio anchor item in stage A (needs a TTS clip).
- Viewport check at 360/390/768/1280 not yet run on the new screens.
- Lesson, Home path and tab labels are still partly English (Continue, My path).
- New Uzbek and placement content is agent-written; human linguistic review is pending.

## Not started in this session
Phases 3-11 are NOT STARTED:
- A1 content to the section 5 targets
- guided day and one-CTA Home
- audio audit
- writing
- tutor/coach fallback
- A2-C2 batches
- release hardening
- FINAL_REPORT.md

## Phase 2 - zero-level onboarding and A1-first placement: PARTIAL (2026-12-02)

Commits: ddca9c0 (staged placement), add8624 (Uzbek first-run choice), 88ce589 (Uzbek login, html lang uz).

Done, with evidence:
- Placement bank v2: stage A 5 A1 anchors and stage B 5 A1/A2 basics, all with Uzbek instructions; stage C bands A2-C2 (at least 2 items per band, 13 items). Bands open one at a time and the test stops at the first band that fails.
- Scoring is pure (`src/lib/placement.ts`): Bilmayman, skip and timeout count as not correct, never as a penalty; failed anchors give A1 from zero; only A1 correct never reaches B2; mixed evidence starts lower. 15 tests in `src/lib/placement.test.ts` (replaced the old tests that asserted the A2 floor the roadmap removes).
- Result screen says 'Tavsiya etilgan boshlang`ich daraja', states it is not an official CEFR/IELTS score, keeps 'Noldan boshlayman', grants no mastery. Local record: version, recommendation, time, answers only (`src/lib/placementStore.ts`).
- First-run choice for a new learner (`src/screens/WelcomeChoice.tsx`, `src/lib/onboarding.ts`): Noldan boshlayman opens lesson 1 in one tap after signup; the choice persists, so reload and returning visits land on Home with Continue. 3 tests in `src/screens/onboarding.test.tsx`.
- Login/signup copy in Uzbek; `<html lang="uz">`.

Checks on 88ce589: tsc exit 0; npm test 569/569 (41 files); STRICT_CLIPS=1 npm test 569/569; validate:content 0 errors; build exit 0; supabase DB tests exit 0 (rls.sql, ai_tickets.sql).

Open in Phase 2:
- Optional audio anchor item in stage A (needs a TTS clip).
- Viewport check at 360/390/768/1280 not yet run on the new screens.
- Lesson, Home path and tab labels are still partly English (Continue, My path); Phase 5 replaces Home with the single Uzbek CTA.
- New Uzbek and placement content is agent-written; human linguistic review pending.

## Not started
Phases 3-11 are NOT STARTED in this session (A1 content to section 5 targets, guided day and one-CTA Home, audio audit, writing, tutor/coach fallback, A2-C2 batches, release hardening, FINAL_REPORT.md).
