# Content inventory - move course content to Supabase

Measured on feat/complete at 1c5f79f (rollback tag pre-content-db). Sizes in bytes from wc -c.

## Content sources (move to DB)

| File | Bytes |
|---|---:|
| src/content/levels/track.json | 609 |
| src/content/levels/a1.json | 304586 |
| src/content/levels/a2.json | 54797 |
| src/content/levels/b1.json | 39147 |
| src/content/levels/b2.json | 42196 |
| src/content/levels/c1.json | 47001 |
| src/content/levels/c2.json | 37029 |
| src/content/placementTest.ts | 9795 |
| src/content/listeningTests.ts | 19071 |
| src/content/speakingPrompts.ts | 6188 |
| src/content/readingPassages.ts | 25638 |
| src/content/writingTasks.ts | 51187 |
| src/content/lab.ts | 6332 |
| src/content/labData.ts | 2976 |
| src/content/tenses.ts | 3619 |

Planned mapping: levels/*.json -> le_levels, le_units, le_lessons, le_vocab, le_lesson_items, le_exercises, le_tasks, le_checkpoints; track.json -> le_tracks; placementTest.ts -> le_placement_items; listening, speaking, reading and writing banks -> le_tasks (skill column); lab, labData and tenses -> to be decided in the schema step (table or JSONB under a release). Ids stay exactly as today.

## Code that stays (engine, not learning material)

- src/content/inflect.ts (regular past and third-person -s engine)
- src/content/helpers.ts (exercise constructors)
- src/content/qa.ts (Language QA checks)
- src/content/types.ts and the type part of levelSchema.ts (the data contract)
- src/content/compile.ts, rewritten as a pure function compileLevel(content)
- src/lib/* scoring, SRS, mastery, guided day, placement grading

## Runtime consumers (sync today, must become async or receive data)

- src/components/BottomTabs.tsx
- src/components/CheckpointPanel.tsx
- src/components/Formula.tsx
- src/exercises/CardTasks.tsx
- src/exercises/SentenceTasks.tsx
- src/exercises/WordTasks.tsx
- src/exercises/options.ts
- src/exercises/registry.ts
- src/exercises/types.ts
- src/lib/grammar.ts
- src/lib/guidedDay.ts
- src/lib/ieltsGate.ts
- src/lib/listening.ts
- src/lib/mastery.ts
- src/lib/placement.ts
- src/lib/reading.ts
- src/lib/reviewTasks.ts
- src/lib/session.ts
- src/screens/FinishScreen.tsx
- src/screens/LearnerHome.tsx
- src/screens/LearnerLayout.tsx
- src/screens/LessonPlayer.tsx
- src/screens/LevelExamScreen.tsx
- src/screens/ListeningScreen.tsx
- src/screens/Me.tsx
- src/screens/PlacementScreen.tsx
- src/screens/ReadingScreen.tsx
- src/screens/SessionPlayer.tsx
- src/screens/SpeakingScreen.tsx
- src/screens/Tenses.tsx
- src/screens/Words.tsx
- src/screens/WritingScreen.tsx
- src/screens/learnerContext.ts
- src/server/backend.ts
- src/server/fakeBackend.ts
- src/server/supabaseBackend.ts
- src/state/ProgressContext.tsx
- src/state/auth.ts
- src/state/model.ts
- src/state/selectors.ts
- src/state/session.ts
- src/content/compile.ts: 7 static JSON imports (track and a1..c2), read at module load
- src/content/spoken.ts: 6 static JSON imports, builds the TTS clip keys
- src/content/levelSchema.ts: 6 dynamic imports (already async)

## Test consumers (will read a pulled DB snapshot)

- src/components/CheckpointPanel.test.tsx
- src/content/qa.test.ts
- src/lib/grammar.test.ts
- src/lib/guidedDay.test.ts
- src/lib/listening.test.ts
- src/lib/mastery.test.ts
- src/lib/placement.test.ts
- src/lib/reading.test.ts
- src/lib/reviewTasks.test.ts
- src/lib/session.test.ts
- src/lib/writingCheck.test.ts
- src/screens/levelExam.test.tsx
- src/state/progress.test.tsx

## Baseline at 1c5f79f

- npx tsc -b: exit 0
- npm test: Tests  943 passed (943)
- STRICT_CLIPS=1 npm test: Tests  943 passed (943)
- npm run validate:content: 0 errors, 0 warnings; A1 at target, A2-C2 below target
- npm run build: exit 0; largest JS chunk index-D1fJTDjm.js 311.05 kB (gzip 93.15 kB)
- audio clips: 1947
- source lines excluding tests (src + api): 16192
