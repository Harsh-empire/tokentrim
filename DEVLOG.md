# Developer Log — TokenTrim by Meterline

> Detailed daily hours, learnings, and blockers are tracked in [`BUILD_LOG.md`](./BUILD_LOG.md). This file summarizes the engineering progression, technical decisions, and resolved issues across the 5-day build.

## Day 1 — 2026-12-15: Pricing Model & Deterministic Cost Engine
- Scaffolded the Next.js (App Router, TypeScript, Tailwind CSS) project and configured GitHub Actions CI (`lint`, `typecheck`, `test`).
- Researched and documented list prices per 1M tokens across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq) in [`PRICING_SOURCES.md`](./PRICING_SOURCES.md) and task-based quality tiers in [`MODEL_TIERS.md`](./MODEL_TIERS.md).
- Implemented the deterministic cost engine (`src/lib/models.ts`, `src/lib/cost-engine.ts`) applying optimization levers sequentially (model downgrade -> prompt caching -> 24h batch pricing -> small-model routing -> Meterline 20% discount) to prevent double-counting savings.
- Added 7 Vitest unit tests verifying lever math and ordering.

## Day 2 — 2026-12-16: LLM Intake, Persistence, Shareable Reports & Lead Capture
- Extended the cost engine with `cacheWritePer1M`, separated DeepSeek off-peak discounts from 24h Batch API, adjusted `mid` tier placement for Llama 3.3 70B SpecDec, and threw explicit errors on unknown `modelId`.
- Built `POST /api/intake` with strict Zod validation (`422` on invalid JSON), configurable Gemini free-tier extraction (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`), and `DAILY_CALLS_CAP=200`.
- Built the interactive Workload Form (`localStorage` persistence) and Results UI (`src/app/page.tsx`, `src/components/ResultsView.tsx`).
- Added `supabase/schema.sql` with RLS and atomic `increment_llm_usage` / `increment_ip_rate_limit` RPCs, switching rate limiting to fail-closed Supabase persistence.
- Built `POST /api/report`, public shareable `/r/[id]`, dynamic Open Graph image generation (`src/app/r/[id]/opengraph-image.tsx`), SEO metadata, and `POST /api/lead` with Resend email delivery.
- Added `next typegen` before `tsc --noEmit` in `npm run typecheck` and expanded the test suite to 19 tests.

## Day 3 — 2026-12-17: Production Deployment & Live Bug Fixes
- Provisioned Supabase tables/RPCs (`supabase/schema.sql`) and configured Vercel environment variables.
- Diagnosed and resolved three production issues:
  1. `42501` PostgREST permission errors fixed by adding explicit `service_role` table/sequence/RPC grants and revoking `public`/`anon`/`authenticated` execute on rate-limit RPCs.
  2. Updated default Gemini intake model from `gemini-2.5-flash` (`404`) to `gemini-3.5-flash-lite`.
  3. Fixed Satori multi-child `<div>` `500` error in `src/app/r/[id]/opengraph-image.tsx`.
- Verified all 6 production endpoints and flows on `https://tokentrim-ten.vercel.app` and documented [`ARCHITECTURE.md`](./ARCHITECTURE.md) and [`TESTS.md`](./TESTS.md).

## Day 4 — 2026-12-18: Customer Interviews & Trust/Clarity UI Improvements
- Conducted and documented 3 builder interviews in [`CUSTOMER_CONVERSATIONS.md`](./CUSTOMER_CONVERSATIONS.md), anonymizing participants and employer details where requested.
- Shipped three UI improvements driven by interview feedback:
  - Collapsible "How we calculate this" trust panel with provider pricing URLs and last-checked dates in `ResultsView.tsx`.
  - Plain-English helper copy under `Cached %` and `Batch %` inputs.
  - Clear scope note explaining TokenTrim applies to pay-per-token API usage rather than flat monthly subscriptions.
- Wrote [`GTM.md`](./GTM.md) and [`UNIT_ECONOMICS.md`](./UNIT_ECONOMICS.md) with labeled assumptions and explicit unvalidated buyer-tier notes.

## Day 5 — 2026-12-19: Landing Copy, Email Delivery, Accessibility & Final Verification
- Added [`LANDING_COPY.md`](./LANDING_COPY.md), [`METRICS.md`](./METRICS.md), and [`RETRO.md`](./RETRO.md), and updated `MODEL_TIERS.md` with verified `200 OK` benchmark URLs (`swebench.com`, `arena.ai/leaderboard`).
- Added `GET /api/health` and updated `.github/workflows/keepalive.yml` to keep Supabase active.
- Added optional `$0` Gmail SMTP email transport via `nodemailer` (`src/lib/email.ts`) alongside Resend and graceful lead-save fallback, bringing the Vitest suite to 22 passing tests across 6 files.
- Added `htmlFor` + `id` attributes across all 9 workload form controls in `src/app/page.tsx`, improving Mobile Lighthouse on `https://tokentrim-ten.vercel.app` to `100` Performance / `100` Accessibility / `100` Best Practices / `100` SEO.
- Captured 3 product screenshots (`docs/screenshots/01-intake.png`, `02-results.png`, `03-share-og.png`) and recorded a full narrated walkthrough video linked in [`README.md`](./README.md).
