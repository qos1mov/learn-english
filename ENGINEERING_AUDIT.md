> Recovered 2026-12-02 from the read-only backup; results below are historical and will be re-measured, not trusted as current.

# Engineering audit — LearnEnglish

Baseline: `main` @ `aaa1241` ("Expand curriculum from A1 to C2 (IELTS 9.0) with level badges"), clean tree, measured on the owner's VPS (`nix`, user `muhamad`).
Remote: `origin https://github.com/qos1mov/learn-english.git` (public). The GitHub tools act as `byStrange`; read access to qos1mov/learn-english is confirmed, push access is **unverified**.

## Measured baseline

| Check | Result |
| --- | --- |
| `npm test` | 14 files, **220 / 220 passed** (jsdom prints "Could not parse CSS stylesheet" noise, not a failure) |
| `STRICT_CLIPS=1 npm test` | **1 failed / 219 passed**: `src/content/lab.test.ts > natural voice clips > cover every text the app can say` — 136 texts have no Kokoro clip |
| `npm run build` | succeeds; `index-Bu8EEjY7.js` **1,104.75 kB** (352.17 kB gzip), `supabaseBackend` 233.81 kB, CSS 363.03 kB; Vite warns about chunks > 500 kB |
| Tracked audio clips | 441 mp3/ogg |
| Secret scan (tree + full history, values masked) | no `sk-` keys, no `ollama` mentions; the only hit is a README placeholder line `SUPABASE_SERVICE_ROLE_KEY=<…never commit it>`. `dist/` contains no `service_role`. |

## Findings

### P0 — security / broken production

- **P0-1 CI deploy broken (confirmed).** The last five "Deploy to GitHub Pages" runs (#4–#8, 2026-12-02) all failed. Run #8 (46843411229, main@aaa1241) fails at step 5 `npm test`. `.github/workflows/deploy.yml:28-30` sets `STRICT_CLIPS: '1'`, and `lab.test.ts` reports 136 texts without a Kokoro clip. Production on Pages is therefore stuck on an older build.
- **P0-4 Wrong English taught (content defect).** The failing-test list in run #8 includes generated past forms `mitigateed`, `exacerbateed`, `corroborateed`, `advocateed`, `facilitateed`. A naive `+ed` rule is applied to verbs ending in `-e`, so learners are shown misspelled V2/V3 forms. Fix the generator and add a regression test before recording any audio for these forms.
- **P0-2 Direct client writes bypass the versioned save.** `supabase/migrations/20261202000000_public_auth.sql:38-44` grants `insert` / `update` on `le_progress` to `authenticated`, scoped to `auth.uid() = user_id`. It is not cross-user, but a client can overwrite `doc` and `version` without the optimistic lock in `le_save_progress`, and with no size limit.
- **P0-3 No payload cap.** `le_save_progress(p_doc jsonb, …)` (`…public_auth.sql:72-113`) accepts any size `jsonb`, so one learner can store unbounded data (storage and egress abuse).

### P1 — core workflows / data integrity

- **P1-1 `display_name` unbounded.** `le_profiles.display_name text not null` (`…public_auth.sql:6`) has no length check; the signup trigger copies user metadata verbatim (`:57`).
- **P1-2 Track is hard-coded.** `readProfile` always returns `trackId: 'g1'` (`src/server/supabaseBackend.ts:32,38`) and `isLearnerProgress` rejects anything but `'g1'` (`src/state/model.ts:109`). The schema still allows `'g2'` (`…public_auth.sql:7`), which is dead since the Kids track was removed (`ac80a1d`).
- **P1-3 README is wrong.** `README.md:3-9,28,38-45,52` describes PIN logins, a teacher panel, `set-pin`, a migration `20261120000000_learn_english.sql` that no longer exists, and bystrange.github.io. The app now uses Supabase email/password auth (`supabaseBackend.ts:57-88`).
- **P1-4 Stale comment.** `src/state/model.ts:13` mentions "the teacher panel", which was removed (`4d10c16`).

### P2 — missing learning functionality

- **P2-1 No AI at all.** No `api/`, no server functions, no provider code. Writing and speaking feedback do not exist.
- **P2-2 Four-skill IELTS experience absent.** Routes (`src/routes.tsx:13-26`) are home, lesson, review, tenses, words and me only. There is no reading, writing, speaking or IELTS listening screen; listening exists only as word and sentence clips inside lessons.
- **P2-3 No placement or adaptive engine.** Spaced review is a fixed 1/2/4/7/14/30-day box system (`README.md:126-131`, `src/lib/srs`). There is no placement test, and difficulty does not adapt.

### P3 — performance / UX

- **P3-1 Single 1.1 MB entry chunk.** No route-level code splitting (`src/routes.tsx` imports every screen eagerly). `src/content/curriculum.json` (62,965 bytes) is statically imported by `src/content/compile.ts:1`.
- **P3-2 Unused dependency.** `recharts@3.10.1` is in `package.json:27` but no file in `src/` imports it.

### P4 — maintainability / ops

- **P4-1 No Vercel config.** No `vercel.json`, no security headers (CSP, Referrer-Policy, Permissions-Policy). The mission targets Vercel, but CI only targets GitHub Pages.
- **P4-2 No quality-gate CI on PRs.** The only workflow is `deploy.yml` (push to main). There is no typecheck or test job for pull requests.
- **P4-3 No database tests.** No `supabase/tests/`, so RLS has never been verified automatically.
- **P4-4 `.gitignore` uses `.env*`.** `.env.example` is tracked anyway (force-added). It holds names only (`VITE_SUPABASE_URL=`, `VITE_SUPABASE_PUBLISHABLE_KEY=`). `.env.local` is ignored and untracked.

## Verified OK

- RLS is enabled on both tables (`…public_auth.sql:19-20`). `select` is own-row only. `le_profiles` update was removed (`20261202000001_lock_track.sql:2`).
- `le_save_progress` is `security definer`, `set search_path = ''`, takes the uid from `auth.uid()` only, and execute is granted to `authenticated` only (`:115-116`).
- The sync engine uses optimistic versioning with merge on conflict (`src/state/sync.ts:140-170`), plus an offline outbox.
- A production build without env shows "not connected" instead of using the fake server (`src/server/index.ts:17-24`).
