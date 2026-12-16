# Build Log

## Day 1 — 2026-12-15
**Hours worked:** 2.5 (includes pricing research across 6 providers; code commits batched at end of session between 18:56–19:34 IST)
**Shipped today:** Scaffolded the TokenTrim Next.js (TypeScript + Tailwind) project, documented official per-1M-token pricing across 6 providers (`PRICING_SOURCES.md`) and task-based quality tiers (`MODEL_TIERS.md`), implemented the deterministic cost engine (`src/lib/models.ts`, `src/lib/cost-engine.ts`), added 7 Vitest unit tests proving no lever double-counting, and set up GitHub Actions CI.
**Learned:** Sequential lever application (downgrade -> caching on the target model -> batch discount -> frontier routing -> Meterline 20% discount) prevents overstating savings when a cheaper model already reduces base token cost.
**Stuck on:** Selecting exact current 2026 model pricing across all 6 providers without relying on stale cached numbers; resolved by checking each provider's current pricing docs.
**Tomorrow:** Build the Plain-English LLM intake API route with strict JSON schema validation, rate limiting, and `$5/day` spend cap, plus the workload input UI with `localStorage` persistence.

## Day 2 — 2026-12-16
**Hours worked:** 1.5 (design/review prep + batched commits between 09:24–09:28 IST)
**Shipped today:** Added cache-write pricing (`cacheWritePer1M`), moved Llama 3.3 70B SpecDec to `mid` tier, separated DeepSeek off-peak from 24h Batch API, switched Gemini 3.8 Flash to standard list pricing, threw explicit errors on unknown `modelId`, built `POST /api/intake` with strict JSON schema validation + IP rate limit + `$5/day` spend cap + `PROMPTS.md`, and shipped the interactive Workload Form (`localStorage` persistence) + Results UI (`11` passing unit tests).
**Learned:** Adding `next typegen` before `tsc --noEmit` fixes Next 16 type-checking on fresh CI checkouts, and accounting for cache-write refresh overhead avoids overestimating caching gains.
**Stuck on:** Balancing `must_stay_frontier` routing vs. cross-provider frontier comparisons; resolved by keeping open-weight 70B in `mid` tier and explicitly separating list-price savings from Meterline's 20% committed discount.
**Tomorrow:** Add real backend persistence for Lead Capture + Shareable Public Result URLs (`/r/[id]`) + dynamic Open Graph image + transactional email delivery.

## Day 3 — 2026-12-16
**Hours worked:** 1.0 (focused implementation, fixes, and browser QA between 09:51–10:25 IST)
**Shipped today:** Separated invalid JSON `422` handling in `POST /api/intake`, made the LLM provider configurable (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`) on free-tier Gemini (`$0` cost, `DAILY_CALLS_CAP=200`), created `supabase/schema.sql` with RLS + atomic `increment_llm_usage` / `increment_ip_rate_limit` RPCs, switched rate limiting to fail-closed Supabase persistence, shipped `POST /api/report` + public `/r/[id]` + `opengraph-image.tsx` + `generateMetadata`, and added `LeadCaptureForm` + `POST /api/lead` with Resend email delivery. Fixed `increment_ip_rate_limit` RPC argument names (`p_ip_hash`, `p_bucket_hour`) in `/api/lead`, extracted `hashIp` into `src/lib/ip.ts` with a unit test (`19` passing tests total), replaced default Next.js metadata with TokenTrim SEO + Open Graph/Twitter tags + `metadataBase`, and verified the UI end-to-end in a browser on `localhost:3000`.
**Learned:** Free-tier LLM endpoints keep intake at `$0` while keeping the provider swap as an env-var change, and fail-closed DB rate limiting ensures cold starts in Vercel serverless never bypass daily caps.
**Stuck on:** Verifying Resend domain in sandbox mode vs. letting leads save cleanly when email fails; resolved by saving the lead first and returning a friendly fallback notice if Resend rejects an unverified recipient.
**Tomorrow:** Run `supabase/schema.sql` in Supabase SQL Editor, add `LLM_API_KEY` + env vars to Vercel, complete the 3rd customer conversation, and write the remaining entrepreneurial markdown docs (`ARCHITECTURE.md`, `TESTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, `METRICS.md`, `RETRO.md`).
