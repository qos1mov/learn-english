# LearnEnglish recovery report (2026-12-02)

- **Repo:** `/home/muhamad/DEV/LearnEnglish`, on local branch `recovery/2026-12-02` off `aaa1241` (qos1mov/learn-english `main`). Nothing is committed or pushed.
- **Sources:** the read-only backup `/home/muhamad/LearnEnglish-recovery-2026-12-02/` and the task's `.scratch/`. Both are only read from.
- **Work files:** `/tmp/le-recovery/` (inventory.md, timeline.md, clips.py, gates/).

## 1. Timeline from 11:00 (Asia/Tashkent)

The command-history log has 145 records. 113 of them are after 11:00, and 8 of those relate to LearnEnglish. Tokens are redacted in every output.

| Time | Event | Status |
|---|---|---|
| 12:36 | `cd MR/LearnEnglish/` and an npm command in `~/MR/LearnEnglish` | confirmed (exit 0) |
| 12:58:27 | `mv MR ~/DEV`: the project moves from `~/MR/LearnEnglish` to `~/DEV/LearnEnglish` | confirmed |
| after 11:00 | `rm -rf` on SubdomenFinder, gaa, Games and 1.blob. None of them are LearnEnglish | confirmed, not related |
| 14:25 | Backup: baseline copies of package.json, docs and tsconfig | file mtime |
| 14:48 | Backup: api/_lib/* (AI provider, validation, auth, rate limit) | file mtime |
| 14:54-14:55 | Backup: state, test and theme snapshots | file mtime |
| 14:58-15:00 | Backup: writing.ts, writingTasks.ts, aiClient.ts | file mtime |
| 15:10-15:15 | Backup: writing.test.ts, WritingScreen.tsx, writing.css, the API route, writing.test.tsx | file mtime |
| 15:17 | Backup: routes.tsx (lazy screens plus the writing route) | file mtime |
| 15:22 | Backup: ci.yml, vercel.json | file mtime |
| 15:36 | Backup: vite.config.ts (manualChunks for the React and router chunks only) | file mtime |
| 15:38:36 | `~/DEV/LearnEnglish` is moved to the Trash (trashinfo DeletionDate). No shell command in the log did this | confirmed effect, unknown cause |
| 15:38-15:52 | Bozor and disktive moves in the log | confirmed, not related |
| before 15:46 | The Trash is emptied. Not in the log | confirmed effect, unknown cause |

The coding itself was done in AI-agent sessions, which this shell log does not record. Their output survives only in the backup.

## 2. Recovered files (64 in the backup)

The full table, with size, sha256, mtime and status, is in `/tmp/le-recovery/inventory.md`.

- **SAME (30):** identical to the clone. No action needed.
- **NEW (27):** restored with `cp --no-clobber`, and 0 `cmp` mismatches against the backup:
  - api/ai/writing-feedback.ts, api/_lib/{auth,handler,ollama,provider,rateLimit,types,validate}.ts, api/__tests__/writing-feedback.test.ts
  - src/content/writingTasks.ts, src/lib/{writing.ts,writing.test.ts,aiClient.ts}, src/screens/{WritingScreen.tsx,writing.test.tsx}, src/theme/writing.css
  - supabase/migrations/20261203000000_harden.sql, 20261203000001_ai_usage.sql, supabase/tests/{00_harness.sql,rls.sql,run-local.sh}
  - vercel.json, .github/workflows/ci.yml
  - ENGINEERING_AUDIT.md, ENGINEERING_LOG.md, PRODUCTION_READINESS.md, AUTONOMOUS_CHECKPOINT.md, each with a 'Recovered 2026-12-02' header
- **DIFF (2), applied whole after review:**
  - `src/routes.tsx`: React.lazy learner screens and the `writing` route. Nothing else from aaa1241 is changed.
  - `vite.config.ts`: manualChunks with only `vendor-react` and `vendor-router`. This is the version without the circular chunk. `base: './'` and the plugin are kept.
- **UNMAPPED (5):** nothing to restore.
  - `themes.ts` and `tokens.css` are identical to `src/theme/*`.
  - `app_head.css` and `app_media.css` are exact line slices of `src/theme/app.css`.
  - `tracked_files.txt` is a file listing.
- The two flat-named migration copies are identical to the existing migrations, so they were ignored.

## 3. Changes restored

This covers the 27 new files, the 2 reconciled files, and the following edits rebuilt by hand. Those edits were lost with the folder and are not in the backup:

- `src/state/model.ts`: an optional `writing?: WritingState` field, shape-checked and normalized. Older saves stay valid.
- `src/state/merge.ts`: `mergeWriting` runs only when one side has `writing`.
- `src/state/ProgressContext.tsx`: `saveWritingDraft` and `addWritingSubmission`, through the existing versioned sync.
- `src/components/BottomTabs.tsx`: a sixth Writing tab. `src/theme/app.css`: tab grid `repeat(6)` and indicator `calc(100% / 6)` (lines 1740 and 1789 only).
- `tsconfig.api.json` plus `api/_lib/env.d.ts`, a local `process.env` type, so `tsc -b` checks api/. It is referenced from tsconfig.json. `@types/node` was not installed.
- `src/screens/flow.test.tsx`: the two Tenses tests now use a real fake-backend login and wait up to 5 s for the lazy screen. Every assertion is kept.

## 4. Not reconstructed

- **136 voice clips recorded today with Kokoro:** lost. The clone's 436 clips match its manifest exactly, with 0 missing and 0 extra, but 136 curriculum texts have no clip. This was already true on aaa1241. No clips were generated or faked.
- **The regular past-tense spelling fix (`regularPast` in src/content/compile.ts) and its test:** lost. The clone still teaches forms such as 'facilitateed'.
- **fakeBackend storage fallback, the server env names in .env.example, the `@types/node` dev dependency:** lost. The last one is replaced by a local type.
- **The AI allowance refund on provider failure:** never implemented. It is still open from review.
- **What moved the folder to the Trash and emptied it:** not in any log.
- **Agent-session reasoning and command output:** not logged.

## 5. Tests and build (saved in /tmp/le-recovery/gates/)

- `npm ci`: exit 0. npm blocked esbuild's postinstall script, and the build still works.
- `npx tsc -b`: exit 0.
- `npm test`: Test Files 17 passed (17). Tests 248 passed (248).
- `STRICT_CLIPS=1 npm test`: Test Files 1 failed, 16 passed (17). Tests 1 failed, 247 passed (248). The one failure is src/content/lab.test.ts, where 136 texts have no clip. It also fails on aaa1241.
- `npm run build`: exit 0, with no circular-chunk warning. Chunk sizes:
  - entry `index` 577.07 kB, over the 500 kB target
  - vendor-react 223.62 kB
  - CardTasks 119.55 kB
  - vendor-router 93.20 kB
  - WritingScreen 22.36 kB
- `grep -rln OLLAMA dist/`: no matches.
- `npm audit --omit=dev`: 0 vulnerabilities.
- `bash supabase/tests/run-local.sh`, on a throwaway /tmp Postgres over a local socket: migrations applied twice, and 'rls.sql: all assertions passed'. No leftover server.

## 6. Remaining issues

1. The strict clip gate is red. Recording the 136 clips needs `npm run audio`, about 9 minutes, with `FFMPEG_BIN=/usr/bin/ffmpeg`.
2. The entry chunk is 577.07 kB, over the 500 kB target.
3. The past-tense spelling bug needs to be fixed again, with a regression test.
4. The AI allowance is consumed before the provider call, so failed calls still use up a learner's requests.
5. OLLAMA_API_KEY is not configured, so live AI feedback is BLOCKED. The route returns 503 `ai_not_configured`.
6. Push to qos1mov/learn-english is BLOCKED: there are no credentials for that owner. Vercel deploy is BLOCKED: there are no credentials and no project.
7. The Writing screen has not had a visual check at 390 px and 1280 px.
8. The restored tracking docs still describe the earlier session. Use this report for current numbers.
9. **Security:** the command-history log stores three Curialy connect service tokens (`cur_env_…`) in plain text. The owner should revoke them. Their values are not shown anywhere in this report.

## 7. Sources untouched

See 'Verification output' below: `sha256sum -c` on the backup and the `.scratch` file count, taken live.

## 8. No commit, push, PR or byStrange interaction

- No github_* tool was used in this recovery.
- No `git commit` or `git push` was run.
- The remote is qos1mov only.
- The live proof is below.

## Verification output (live)

```
backup: sha256sum -c OK
backup scratch files: 64
.scratch files: 64
branch: recovery/2026-12-02
HEAD: aaa1241a10b01fe00ffa969bed58cabe2eb49fdc
commits: 15
aaa1241 Expand curriculum from A1 to C2 (IELTS 9.0) with level badges
origin	https://github.com/qos1mov/learn-english.git (fetch)
origin	https://github.com/qos1mov/learn-english.git (push)
status entries: 28
secret scan: 0 files
```
