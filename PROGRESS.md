# Progress — `feat/coach`

Branch: `feat/coach` (from `main` @ `a9ac61f`).

## Phases
- [ ] **Phase 1 — Activity tracking:** strict active time (visible + focused + input/audio in last 90s), open time, times left, answers, accuracy, too-fast answers, Daily Report screen, transparent tracking notice.
- [ ] **Phase 2 — Guided day:** single "Start" button running due review → grammar → listening → reading → writing/speaking in order, resumable after reload.
- [ ] **Phase 3 — Mastery gates:** 80%+ unit gate, mistakes via spaced repetition, weekly test, no missed-day debt pileup.
- [ ] **Phase 4 — Strict coach:** rule-based Uzbek-first messages (blunt/sarcastic on effort & mistakes, never insulting, acknowledges good work).
- [ ] **Phase 5 — Universal AI tutor:** server-side only (`api/_lib`), Uzbek explanations, level/mistakes/activity context, creates practice, never decides level passing, works without `OLLAMA_API_KEY`.
- [ ] **Phase 6 — Content expansion:** original A1–B1+ units, words, exercises, reading, listening, answer-key checks, `npm run audio`.

## Verification log
- Baseline (`main` @ `a9ac61f`): `tsc -b`, `STRICT_CLIPS=1 npm test` (24 files, 298 tests), `npm run build` all passing.
