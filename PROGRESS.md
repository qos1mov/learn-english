# Progress — `feat/levels`

Branch: `feat/levels` (from `main` @ `a9ac61f`).

## Step 0 — Orchestrator Setup
- [x] Split `curriculum.json` into `src/content/levels/{track,a1,a2,b1,b2,c1,c2}.json`.
- [x] Shared schema & lazy level loader (`src/content/levelSchema.ts`), merged compiler (`src/content/compile.ts`).
- [x] Cross-level uniqueness, evidence, transcript, and exam validation tests (`src/content/levels.test.ts`).

## Level Subagents (A1–C2)
- [x] **A1:** pronouns, am/is/are, articles, plurals, sentence building + 2 new units, skills & 80% exam (`a1.json`, `a1.test.ts`).
- [x] **A2:** Present Simple, Past Simple (regular/irregular), travel/shopping/comparatives + 2 new units, skills & 80% exam (`a2.json`, `a2.test.ts`).
- [x] **B1:** Present Perfect, Future, modals, 1st conditional + 2 new units, skills & 80% exam (`b1.json`, `b1.test.ts`).
- [x] **B2:** Conditionals, passive, reported speech, global topics + 2 new units, skills & 80% exam (`b2.json`, `b2.test.ts`).
- [x] **C1:** Academic English, hedging, nominalisation, inversion + 2 new units, skills & 80% exam (`c1.json`, `c1.test.ts`).
- [x] **C2:** IELTS Band 9 precision, cleft sentences, ellipsis, synthesis + 2 new units, skills & 80% exam (`c2.json`, `c2.test.ts`).

## Cross-Review & Final Verification
- [x] 6 independent reviewer subagents audited each level (fixed typos/ambiguities in A1, C1, C2).
- [x] Progression & zero duplicates across levels verified (`levels.test.ts`, `content.test.ts`).
- [x] Generated Kokoro TTS audio for all new texts (`940 clips`, `401 new`, `6.7 MB`).
- [x] Final `tsc -b`, `STRICT_CLIPS=1 npm test`, `npm run build` & commit on `feat/levels`.

## Note on Unfinished / Out-of-Scope
- New `reading`, `listening`, `speaking`, `writing`, and `exam` sections inside `a1..c2.json` are structured, validated by tests, and lazily loadable via `loadLevelContent()`, but are not yet wired into dedicated level-exam UI screens (UI screens currently use `readingPassages.ts`, `listeningTests.ts`, `speakingPrompts.ts`, `writingTasks.ts`).
- Separate branch `feat/writing` (`5be6626`) holds the dedicated A1–C2 Writing Path in its isolated worktree; `feat/coach` (`dd2cad4`) holds Phase 1 (activity tracking).
