> Recovered 2026-12-02 from the read-only backup; results below are historical and will be re-measured, not trusted as current.

# Production readiness — LearnEnglish

Status legend: PASS (verified with evidence) · PARTIAL (implemented, incomplete) · FAIL (broken or missing) · BLOCKED (needs unavailable access or authorization).
Last updated: round 1, baseline main @ aaa1241 plus uncommitted round-1 work.

| Area | Status | Evidence |
| --- | --- | --- |
| Unit/component tests (plain) | PASS | `npm test`: 14 files, 220/220 passed at baseline |
| Strict audio test (`STRICT_CLIPS=1`) | FAIL | 136 texts without a Kokoro clip (`src/content/lab.test.ts`); recording pending via `tools/tts` |
| CI deploy (GitHub Pages) | FAIL | Runs #4–#8 failed at `npm test` (run 46843411229, main@aaa1241) |
| Curriculum correctness (regular past forms) | PARTIAL | Generator fixed (`regularPast` in `src/content/compile.ts`) and regression test added; not yet committed, and clips for the corrected forms are not yet recorded |
| Production build | PASS | `npm run build` OK at baseline |
| Bundle size (entry < 500 kB) | FAIL | Entry chunk 1,104.75 kB (352.17 kB gzip) |
| RLS enabled, own-row select | PASS | `20261202000000_public_auth.sql:19-36` (verified by reading the SQL; automated test pending) |
| RLS automated test | FAIL | No `supabase/tests/` yet |
| Versioned save cannot be bypassed | FAIL | Direct client insert/update on `le_progress` allowed (`…public_auth.sql:38-44`) |
| Progress payload size cap | FAIL | `le_save_progress` accepts unbounded `jsonb` |
| Secret hygiene (tree + history) | PASS | Masked scan found no keys; `dist/` has no `service_role`; `.env.local` is untracked |
| AI feedback (Ollama Cloud) | FAIL | No server code exists; `OLLAMA_API_KEY` is not provided (BLOCKED for live calls) |
| IELTS Writing | FAIL | No screen |
| IELTS Speaking | FAIL | No screen |
| IELTS Reading | FAIL | No screen |
| IELTS Listening (beyond word/sentence clips) | FAIL | No screen |
| Placement / adaptive engine | FAIL | Fixed 1/2/4/7/14/30-day boxes only |
| Vercel config + security headers | FAIL | No `vercel.json` |
| PR quality-gate CI | FAIL | Only `deploy.yml` exists |
| Documentation accuracy | FAIL | README describes the removed PIN logins and teacher panel |
| Push to `origin` (qos1mov/learn-english) | BLOCKED (unverified) | GitHub tools act as byStrange; push permission not yet confirmed |
| Vercel production deploy | BLOCKED | No Vercel credentials or project available in this task |
| Production DB migrations | BLOCKED | No authorization or backup plan recorded for project jhzkiibzgwuvxvwvxuwu |
