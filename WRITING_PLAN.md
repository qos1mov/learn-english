# Writing Path Plan (A1 → C2 / IELTS Band 9)

A structured, stage-by-stage Writing Path for Uzbek-speaking learners, progressing from single-sentence A1 foundations to full timed C2 / IELTS Band 9 mock tasks.

## 1. Stages & Unlocking

| Stage | Label | Focus | Typical Length | Timer | Unlock Rule |
|---|---|---|---|---|---|
| `A1` | A1 · Boshlang'ich | Word order, copying, gap-filling, one sentence at a time | 4–18 words (1 sentence) | None | Unlocked by default |
| `A2` | A2 · Kundalik | 3–5 connected sentences, daily routine, past events, short messages | 25–65 words (3–5 sentences) | None | Pass all A1 tasks |
| `B1` | B1 · O'rta | Paragraphs, linking words, emails, opinions with reasons | 60–130 words (1–2 paragraphs) | Optional / none | Pass all A2 tasks |
| `B2` | B2 · IELTS Asoslari | IELTS Academic Task 1 (charts, tables, process, map) & Task 2 essay structure | 150+ (Task 1) / 250+ (Task 2) | 20m / 40m | Pass all B1 tasks |
| `C1` | C1 · Akademik | Argumentation, cohesion, paraphrasing, academic vocabulary | 160+ (Task 1) / 260+ (Task 2) | 20m / 40m | Pass all B2 tasks |
| `C2` | C2 · Band 9 Mock | Precision, hedging, register/style, full timed mock tests | 170+ (Task 1) / 270+ (Task 2) | 20m / 40m (timed) | Pass all C1 tasks |

### Compatibility with Existing Saved Drafts & Submissions
- All 10 existing `WRITING_TASKS` IDs (`t1-commute`, `t1-water`, `t1-library`, `t1-energy`, `t2-remote-work`, `t2-university-free`, `t2-city-traffic`, `t2-children-phones`, `t2-local-shops`, `t2-learning-languages`) are preserved and mapped into `B2`, `C1`, and `C2` stages.
- `normalizeWriting()` continues to accept existing `WritingState` (`drafts`, `submissions`) without migration loss.
- If a learner already has a saved draft or submission for any task in a locked stage, that task remains accessible so no prior work is lost or hidden.

## 2. Lesson Structure (Every Task)

Every task follows a 4-step pedagogical flow:
1. **Tushuntirish (`explain`)**: Short Uzbek explanation (`explanationUz`) covering the grammar, structure, or IELTS strategy for the task.
2. **Namuna (`model`)**: Original level-appropriate model answer (`modelAnswer.text`) with 2–3 concise Uzbek notes (`modelAnswer.notesUz`) explaining why it works.
3. **Mashq (`practice`)**: Guided interactive practice before free writing:
   - `word-order`: Tap/click scrambled word tiles to build a correct sentence (especially A1).
   - `gap-fill`: Fill in missing words/connectors in a guided sentence or paragraph (A1–B2).
   - `sentence-starters`: Fading sentence starters & structural hints.
   - **Hint fading**: Based on how many tasks the learner has passed in the current stage (`0` passed → `full` hints & starters; `1+` passed → `light` hints; `2+` passed → `none` / hidden by default, with an optional "Yordamni ko'rsatish" peek button).
4. **Yozish (`write`)**: Free writing editor with live word count, level-appropriate target/timer, offline check, optional AI feedback (when `OLLAMA_API_KEY` is configured on the server), and side-by-side version comparison.

## 3. Tasks by Stage (Original Material)

### Stage A1 (3 tasks — 1 sentence at a time, no timers, no 150-word tasks)
1. `a1-intro-sentence` — Introducing yourself (`Men haqimda bitta gap`): Subject + `am/is` + noun/adjective.
2. `a1-daily-habit` — A simple daily habit (`Kundalik odat`): Subject + Present Simple verb + time/place.
3. `a1-like-food` — Expressing likes (`Yoqtirgan narsa`): `I like ... because ...` / simple preference sentence.

### Stage A2 (3 tasks — 3–5 connected sentences)
1. `a2-daily-routine` — My weekday morning (`Ertalabki rejim`): 3–5 connected sentences with `First`, `Then`, `After that`.
2. `a2-last-weekend` — Last weekend (`O'tgan dam olish kuni`): 3–5 sentences in Past Simple.
3. `a2-short-message` — Message to a friend (`Do'stga qisqa xabar`): Inviting a friend and suggesting a time/place.

### Stage B1 (3 tasks — paragraphs, linking words, emails, opinions)
1. `b1-email-teacher` — Polite email (`O'qituvchiga xat`): Explaining an absence and asking for homework.
2. `b1-opinion-parks` — Opinion paragraph (`Shahar bog'lari`): Giving an opinion with 2 reasons using `because`, `for example`, `in addition`.
3. `b1-compare-life` — City vs village (`Shahar va qishloq`): Comparing two places in a structured paragraph with contrast linkers (`however`, `while`, `on the other hand`).

### Stage B2 (4 tasks — IELTS Task 1 data/process/map + Task 2 essay structure)
1. `t1-commute` — How people travel to work (table, 2005–2025).
2. `t1-water` — Household water use (table, Country A vs B).
3. `b2-t1-process` — How glass bottles are recycled (6-stage process diagram/steps).
4. `t2-remote-work` — Working from home (advantages outweigh disadvantages).

*(Plus `b2-t1-map` — Town centre redevelopment 2000 vs 2025, or mapped cleanly across B2/C1/C2 so all 4 Task 1 types—table/chart, process, map—are covered.)*
Let's include `b2-t1-map` in B2 or C1 so B2 covers charts/tables, process, map, and Task 2!
Specifically:
- B2: `t1-commute` (table), `t1-water` (table), `b2-t1-process` (process), `b2-t1-map` (map), `t2-remote-work` (Task 2 structure).
- C1: `t1-library` (data comparison), `t1-energy` (trend grouping), `t2-university-free` (discuss both views), `t2-city-traffic` (causes & solutions), `t2-children-phones` (positive/negative).
- C2: `t2-local-shops` (timed mock), `t2-learning-languages` (timed mock), `c2-hedging-report` (precision & hedging timed mock).

## 4. Pass Rules

- **A1**: Passes when offline check has 0 blocking errors:
  - Word count within `[minWords, maxWords]` (e.g. 4–22 words),
  - Sentence count = 1 (or 1–2 for compound),
  - Starts with capital letter, ends with `.`, `!`, or `?`,
  - Includes required target word/pattern (with flexible alternatives).
- **A2**: Passes when offline check has 0 blocking errors:
  - Word count >= `minWords` (e.g. 25 words),
  - 3–6 sentences,
  - Capitalization & ending punctuation valid,
  - At least 1–2 required/alternative connectors or target words used.
- **B1**: Passes when offline check has 0 blocking errors:
  - Word count >= `minWords` (e.g. 60 words),
  - At least 3 sentences,
  - Capitalization & ending punctuation valid,
  - Required linking words / structure markers (or valid alternatives) present.
- **B2 / C1 / C2**: Passes when EITHER:
  - Offline check passes (word count >= `minWords`, multiple sentences/paragraphs, punctuation & capitalization OK, required academic/overview elements present), OR
  - AI feedback is received with `overall >= stagePassBand` (B2: 5.5, C1: 6.5, C2: 7.0; if AI returns a lower band, the learner is encouraged to revise and resubmit, while offline check still gives immediate structural feedback).
  - *Note*: For B2–C2 offline pass, we mark it as `"Oflayn tekshiruvdan o'tdi (tuzilma)"` (passed structure check) so the learner can progress even without `OLLAMA_API_KEY`, while clearly noting that AI is needed for Band estimation.

## 5. Offline Feedback Rules (`checkWritingOffline`)

- **Checks performed locally (zero network)**:
  1. **Capitalization**: First letter of text and start of sentences after `. ! ?`; standalone `i` → `I`.
  2. **Punctuation**: Ends with `.`, `!`, or `?`; warns on missing space after punctuation or repeated spaces.
  3. **Length & Sentence Count**: Exact word count vs stage `minWords`/`maxWords` and expected sentence/paragraph count (e.g., A1 = 1 sentence; A2 = 3–5 sentences; B1+ = multi-sentence/paragraphs).
  4. **Required Words / Flexible Alternatives**: Each task may specify `requiredAnyOf: string[][]` (groups of acceptable alternatives, e.g. `['because', 'since', 'as']`), so valid synonyms/alternatives are never marked wrong.
  5. **Word-Order / Structure Hints**: Gentle, non-blocking suggestions for common Uzbek-learner patterns (e.g., `I am` vs `I` + adjective without `am/is/are`, repeated adjacent words like `the the`).
- **Transparency**: Every offline report displays a clear notice:
  `"Oflayn tekshiruv faqat yuzaki qoidalarni (bosh harf, tinish belgilari, so'z soni va kerakli so'zlar) tekshiradi. Ma'no, mantiq va murakkab grammatikani tekshira olmaydi."`
- **No false negatives**: Never rejects valid paraphrases or alternative phrasings; structure hints are advisory unless a core requirement (length, capitalization, ending punctuation, required group) fails.

## 6. AI Feedback Rules (Server-side with `OLLAMA_API_KEY`)

- Uses `POST /api/ai/writing-feedback` (server-side only; `OLLAMA_API_KEY` never exposed to browser).
- Accepts optional `stage` (`A1`–`C2`) so the server can validate stage-appropriate minimum word counts (while keeping `50–1200` default for standard `task1`/`task2` requests).
- System prompt instructs the model:
  - Explain mistakes in **Uzbek (Latin script)**, focusing on **at most 3 main mistakes** overall / per response so beginners and intermediate learners aren't overwhelmed.
  - Explicitly **ask the learner to rewrite** (`nextSteps` / Uzbek rewrite prompt).
  - Always label Band scores as **estimates** (`Taxminiy baho — rasmiy IELTS bali emas`).
- Server (`api/_lib/validate.ts`) continues to strictly validate the JSON shape, recompute `overall`, and preserve backward compatibility with all existing client and API contracts.

## 7. Mistake & Version Tracking

- **Mistake tracking**:
  - Offline checks and AI feedback categorize recurring issues (e.g., `capitalization`, `punctuation`, `pronoun_i`, `word_count`, `sentence_count`, `missing_connector`, `repeated_word`, `missing_be_verb`).
  - Stored in `WritingState.mistakes` (capped to top 12 categories so progress doc stays compact).
  - Surfaced in later tasks as a **"Takroriy xatolaringiz"** reminder card during Guided Practice & Free Writing.
- **Version tracking**:
  - Saved in `WritingState.versions` (per task, keeping up to 3–5 recent snapshots, capped to protect sync doc size).
  - Learners can click **"Versiyalarni solishtirish"** to view **Oldingi versiya** and **Yangi versiya** side-by-side (2 columns on desktop `1280px`, stacked/tabbed on mobile `390px`), with word count and issue count delta.
