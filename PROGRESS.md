# Progress — `feat/levels`

Branch: `feat/levels` (from `main` @ `a9ac61f`).

## Step 0 — Orchestrator Setup
- [x] Split `curriculum.json` into `src/content/levels/{track,a1,a2,b1,b2,c1,c2}.json`.
- [x] Shared schema & lazy level loader (`src/content/levelSchema.ts`), merged compiler (`src/content/compile.ts`).
- [x] Cross-level uniqueness, evidence, transcript, and exam validation tests (`src/content/levels.test.ts`).

## Level Subagents (A1–C2)
- [ ] **A1:** pronouns, am/is/are, sentence building + full syllabus, skills & 80% exam
- [ ] **A2:** Present Simple, Past Simple (regular/irregular) + full syllabus, skills & 80% exam
- [ ] **B1:** Present Perfect, Future + full syllabus, skills & 80% exam
- [ ] **B2:** Conditionals, global topics + full syllabus, skills & 80% exam
- [ ] **C1:** Academic English + full syllabus, skills & 80% exam
- [ ] **C2:** IELTS Band 9 precision + full syllabus, skills & 80% exam

## Cross-Review & Final Verification
- [ ] 6 independent reviewer subagents (one per level, never reviewing own work)
- [ ] Fix reviewer findings, check progression & duplicates across levels
- [ ] Generate audio (`npm run audio`)
- [ ] Final `tsc -b`, `STRICT_CLIPS=1 npm test`, `npm run build`
