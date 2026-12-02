# Progress — `feat/complete`

Unified branch combining `feat/levels`, `feat/coach`, and `feat/writing`.

## Completed
- [x] **Levels (`feat/levels`):** Split `curriculum.json` into `a1..c2.json`, cross-reviewed by 6 independent reviewers, 940 TTS audio clips generated.
- [x] **Phase 1 (`feat/coach`):** Strict 90s active-time tracking, open time, times left, answers, accuracy, too-fast answers, Daily Report screen (`DailyReportScreen.tsx`).
- [x] **Writing Path (`feat/writing`):** Merged cleanly (A1–C2 stages, offline checker, mistakes, version comparison).

## Remaining Phases
- [ ] **Phase 2 — Guided day:** single "Start" button running due review → grammar → listening → reading → writing/speaking in order, resumable after reload.
- [ ] **Phase 3 — Mastery gates:** 80%+ unit gate, mistakes via spaced repetition, weekly test, level exam UI (`a1..c2.json`), no missed-day debt pileup.
- [ ] **Phase 4 — Strict coach:** rule-based Uzbek-first messages (blunt/sarcastic on effort & mistakes, never insulting, acknowledges good work).
- [ ] **Phase 5 — Universal AI tutor:** server-side only (`api/_lib`), Uzbek explanations, sees level/mistakes/activity, creates practice, never decides level passing, works without `OLLAMA_API_KEY`.
