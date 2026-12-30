# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start Next.js dev server (http://localhost:3000)
- `npm run build` — production build
- `npm run start` — run the built app
- `npm run lint` — ESLint (uses `eslint-config-next`, flat config in `eslint.config.mjs`)
- `npm test` — unit tests for the pure logic in `lib/*.test.ts` (Node's built-in runner; test files import with a `.ts` extension)

### Database migrations

Migrations are plain SQL files in `supabase/migrations/`, named `<YYYYMMDDHHMMSS>_<topic>.sql`. Apply with:

```bash
set -a && source .env.local && set +a && \
  psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/<file>.sql
```

`SUPABASE_DB_URL` is a pooled superuser connection string used only locally for migrations — it bypasses RLS by design and must not be referenced from app code.

When adding a schema change, write a new SQL file. Wrap multi-statement migrations in `begin; ... commit;` so they're atomic. **Other-app tables in the same Supabase project (`babies`, `events`, `invites`, `memberships`, `users`, `baby_invites`) must remain untouched** — every statement should be scoped explicitly to `chinese_*`.

## Architecture

ChineseDuDu (中文读读) is a Next.js 16 / React 19 app for learning a target language by reading AI-written serial stories, one episode at a time. Originally Chinese-only — the `chinese_*` table prefix and many file/component names predate multi-language support and now also serve `zh-TW`, `ja`, `ko`, `de`, `it`, `es`. Don't rename the tables; do branch on `language` in any new code.

### Stack

- Next.js App Router with **server actions** for auth and DB work. Slow model work (planning a series, writing an episode) is in route handlers under `app/api/series/`.
- Supabase (`@supabase/ssr`) for auth + Postgres. Two clients: `utils/supabase/server.ts` (cookie-based, for server components / actions) and `utils/supabase/client.ts` (browser).
- LLM calls all go through `lib/llm.ts`. Default provider is Anthropic (Sonnet for writing, Haiku for lookups); OpenAI is a per-user option (`llm_provider`).
- `fsrs.js` for spaced-repetition scheduling of vocab cards.
- Series episodes are segmented and glossed by the model and stored in `chinese_stories.annotation`; `lib/segment.ts` (`segmentit`, regex) is the fallback and serves old one-off stories. `pinyin-pro` gives pinyin.
- **CC-CEDICT** (`lib/dictionary/cedict.ts`, data at `lib/dictionary/data/cedict.json`) — public-domain Chinese-English dictionary, ~125k entries indexed by both simplified and traditional. Loaded into server memory on first use; the lookup chain is **per-user vocab cache → CC-CEDICT (Chinese only) → LLM fallback**. Refresh via `node scripts/sync-cedict.mjs` (writes the JSON). Licensed CC BY-SA 4.0; attribution shown at the bottom of Settings.
- Tailwind v4, themed entirely in `app/globals.css` (there is no Tailwind config file). `retro-*` colours each hold a light and a dark value via `light-dark()`; the mode follows the device unless a `theme` cookie sets `data-theme`. Use the tokens and the shared `btn`, `link`, `field`, `page` classes, not raw colours. Fonts live in `lib/fonts.ts`; mark story-language text with `lang` so it gets the CJK face.
- Covers are drawn in code: `components/CoverArt.tsx` has one paper-cut scene per motif in `lib/covers.ts`. Classics name theirs in the catalogue; the planner picks one for a reader's own idea.
- Path alias `@/*` → repo root.

### Data model

Five user-scoped tables, all prefixed `chinese_`:
- `chinese_profiles` — `id` (= `auth.users.id`), `target_language`, `font_size`, `debug_mode`, plus older fields (`hsk_level`, `pinyin_preference`, `script_preference`).
- `chinese_series` — one serial story: `premise`, `world` (cast, tone, secrets), `plan` (one entry per episode), `level` (a real number that drifts with how much the reader understands), and `draft` + `preparing_since` (the half-written next episode and its lock).
- `chinese_stories` — episodes (`series_id`, `episode_number`, `annotation`, `planned_words`, `tapped_words`, `unique_word_count`) and old one-off stories (`series_id` null).
- `chinese_vocab_items` — per-user words, captured when an episode is written. `status ∈ {seen, new, learning, review, relearning, known}` plus FSRS fields. **`known_at` is the only test for "known"**: set after 3 episodes finished without tapping the word (`clean_reads`), a flashcard stability of 21+ days, or by hand; a tap clears it. `seen` with `clean_reads = 0` means the word is in an episode not finished yet, so keep it out of lists and counts. Known characters are derived from known words (`lib/progress.ts`), never stored.
- `chinese_reviews` — append-only log of FSRS ratings (1=Again … 4=Easy).

Most queries are filtered by both `user_id` and `language` (the active `target_language` from the user's profile). When adding queries, follow this pattern.

### Core flows

- **Starting a series** (`/series/new` → `POST /api/series`): a classic from `lib/catalog.ts` or the reader's own idea is planned into 10 episodes, each with beats, a cliffhanger, and target words.
- **Writing an episode** (`POST /api/series/[id]/prepare`, prompts in `lib/story-engine.ts`): draft → edit → annotate, one stage per request so each stays short. State is saved between stages, so any tab can resume. The client drives it with `lib/hooks/use-prepare-episode.ts`; the reader starts the next episode when the reader is halfway through this one.
- **Reading** (`components/EpisodeReader.tsx`): definitions come from the stored annotation, so taps are instant. Taps go through `recordTap`; `finishEpisode` counts evidence and returns what was gained. `components/Reader.tsx` is only for old one-off stories.
- **Database functions**: `chinese_claim_series`, `chinese_publish_episode`, `chinese_record_tap`, `chinese_finish_episode` keep multi-row changes atomic. They run as the user, under RLS.
- **Progress** (`/progress`): words and characters known, growth, understanding per episode, HSK coverage (`lib/data/hsk.json`, refresh with `node scripts/sync-hsk.mjs`).
- **Review** (`app/review/`, "Practice" in the UI): FSRS cards for tapped words, shown in the sentence they came from. `submitReview` writes the new state, keeps `known_at` right, and logs to `chinese_reviews`.

### Layout

`app/layout.tsx` loads the user's language and wraps pages in `components/AppNav.tsx` (top bar, plus bottom tabs on phones; hidden on sign-in and story pages). Most pages assume an authenticated user and `redirect('/login')` when there isn't one — keep that pattern. Ask before destructive actions with `ConfirmButton`, never `confirm()`/`alert()`.

### Environment

Runtime env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`. `SUPABASE_DB_URL` is for migrations only and must not be referenced from app code. Deployment guide for Vercel lives at `.agent/workflows/deploy_to_vercel.md`.
