> Recovered 2026-12-02 from the read-only backup; results below are historical and will be re-measured, not trusted as current.

# Engineering log — LearnEnglish

Chronological record of what was done, with the exact evidence. Newest last.

## Round 1 (follow-up #1)

### Baseline (main @ aaa1241)
- `git remote -v`: origin = https://github.com/qos1mov/learn-english.git. GitHub tools act as byStrange; read access confirmed, push access unverified.
- `npm test`: 14 files, 220/220 passed.
- `STRICT_CLIPS=1 npm test`: 1 failed / 219 passed (`src/content/lab.test.ts`, 136 texts without a Kokoro clip).
- `npm run build`: OK; entry `index-Bu8EEjY7.js` 1,104.75 kB (352.17 kB gzip), `supabaseBackend` 233.81 kB, CSS 363.03 kB.
- GitHub Actions: Deploy to GitHub Pages runs #4–#8 all failed; #8 (46843411229) fails at `npm test` (STRICT_CLIPS).
- Secret scan (tree + full history, values masked): no `sk-` keys and no `ollama` mentions; the only hit is a README placeholder line. `dist/` has no `service_role`.

### Fix: misspelled regular past forms (P0-4)
- Cause: `src/content/compile.ts:68` used `r[0] + 'ed'`, producing achieveed, improveed, analyzeed, demonstrateed, mitigateed, exacerbateed, corroborateed, advocateed, facilitateed.
- Change: new exported `regularPast()`: -e → +d, consonant+y → -ied, else +ed. Consonant doubling stays explicit in the data (stop:stopped), because stress can't be read from spelling (visit, listen, develop must not double).
- Test: new `src/content/regularPast.test.ts` (rule cases plus checks over the compiled curriculum). `npx vitest run src/content`: 3 files, 120/120 passed.
- Remaining: the 136 missing voice clips still fail STRICT_CLIPS. Next: install `tools/tts` dependencies and run `npm run audio`.
