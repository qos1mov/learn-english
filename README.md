# Learn English

An English-learning web app for Uzbek-speaking learners, covering **A1 to C2 (IELTS 9.0)** with lessons, spaced repetition, a Tenses sentence lab, a word bank, IELTS Writing practice with AI feedback, and natural Kokoro voice clips.

- **Learn:** Guided A1–C2 units with grammar formulas, listening, speaking/typing, and sentence-building exercises.
- **Review:** Spaced-repetition flashcards (1 / 2 / 4 / 7 / 14 / 30-day boxes) with due-count badges.
- **Tenses:** Interactive sentence lab with live grammar feedback.
- **Words:** Searchable vocabulary & verb bank (V1 · V2 · V3) with audio playback.
- **Writing:** IELTS Academic Task 1 & Task 2 practice with timed drafts, word counts, and criterion-by-criterion AI feedback.
- **Me:** Profile, daily streak, XP, Uzbek hint toggle, navigation layout preference, and account sync.

## Run locally

Requires **Node 20+**.

```bash
npm ci                 # install dependencies
npm run dev            # start Vite dev server
npm run dev -- --host  # expose on local network for mobile testing
npm test               # run unit & component tests (use STRICT_CLIPS=1 to require all audio clips)
npm run build          # typecheck (app + api) and build dist/
npm run preview        # preview the production build locally
```

**Without `.env.local` (development/demo only):** `npm run dev` uses an in-browser fake backend (`src/server/fakeBackend.ts`). A production build without `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` reports that the app is not connected to the server.

## Connect Supabase

1. Apply the migrations in `supabase/migrations/` in order (`20261202000000_public_auth.sql`, `20261202000001_lock_track.sql`, `20261203000000_harden.sql`, `20261203000001_ai_usage.sql`).
2. Create `.env.local` from `.env.example` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. To verify RLS and RPC isolation locally against Postgres, run:

```bash
bash supabase/tests/run-local.sh
```

## AI Writing feedback (Vercel)

`POST /api/ai/writing-feedback` (`api/ai/writing-feedback.ts`) is a Vercel Node.js function that verifies the learner's Supabase JWT, enforces a per-user daily allowance via `le_ai_consume`, and requests structured IELTS feedback from Ollama Cloud (`OLLAMA_API_KEY`).

- Required server env vars on Vercel: `SUPABASE_URL` (or `VITE_SUPABASE_URL`), `SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`), `OLLAMA_API_KEY`.
- Optional server env vars: `OLLAMA_MODEL` (defaults to `gpt-oss:120b`), `AI_DAILY_LIMIT` (defaults to `10`), `SUPABASE_SERVICE_ROLE_KEY` (refunds a learner's allowance if the upstream model fails).

If `OLLAMA_API_KEY` is not set, the endpoint returns `503 ai_not_configured` and the Writing screen preserves the learner's draft locally.

## Curriculum & voice clips

- Curriculum data lives in `src/content/curriculum.json` and is compiled by `src/content/compile.ts`.
- After adding or changing English words/sentences, regenerate missing Kokoro voice clips in `public/audio/tts/`:

```bash
npm --prefix tools/tts ci
FFMPEG_BIN=/usr/bin/ffmpeg npm run audio
```

## CI & Deployment

- `.github/workflows/ci.yml` runs `tsc -b`, `STRICT_CLIPS=1 npm test`, `npm run build`, secret-leak checks on `dist/`, and `supabase/tests/run-local.sh`.
- `vercel.json` configures the Vercel build, `/api/**` function timeout, and strict security headers (CSP, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
- `.github/workflows/deploy.yml` builds and deploys the static app to GitHub Pages on pushes to `main`.
