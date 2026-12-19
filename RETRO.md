# Retrospective (Draft — Rewrite in Your Own Words)

## 1. Hardest Bug I Hit
*(Draft — rewrite in your own words)*

The hardest debugging chain happened right after wiring Supabase and deploying Day 3 to Vercel (`tokentrim-ten.vercel.app`). On initial live end-to-end testing, all three backend routes (`/api/intake`, `/api/report`, and `/api/lead`) returned HTTP `503`. At first I suspected missing Vercel environment variables or an unmigrated schema, because `POST /api/report` and `POST /api/lead` returned `"Could not save report"` and `"Could not save your request"`. However, `/api/lead` was actually getting past the `increment_ip_rate_limit` RPC call and failing only on `supabase.from("leads").insert(...)`.

Running a direct diagnostic query against Supabase revealed Postgres error `42501: permission denied for table reports`. The `SECURITY DEFINER` RPC functions worked, but direct PostgREST inserts from `service_role` failed because the raw SQL schema had not granted `SELECT`/`INSERT`/`UPDATE` on the tables to `service_role`. Adding explicit `GRANT` statements in `supabase/schema.sql` (`f24cba4`), running them in the Supabase SQL Editor, and later revoking `PUBLIC`/`anon`/`authenticated` execute privileges on the RPCs (`3764fa2`) fixed all `503`s. Immediately after, `/r/[id]/opengraph-image` returned HTTP `500` on live production: testing locally showed `next/og` (Satori) threw an error because `Free LLM Cost Optimizer • Report #{id}` had two JSX child nodes inside a `<div>` without `display: "flex"`. Adding `display: "flex"` and a single template string (`1c59c10`) resolved it to `200 image/png`.

---

## 2. Decisions I Reversed
*(Draft — rewrite in your own words)*

I reversed three key architectural decisions between Day 2 and Day 5 as real deployment constraints surfaced:

1. **Hardcoded OpenAI intake → Configurable free-tier LLM provider:** Originally `POST /api/intake` was wired to OpenAI (`gpt-4o-mini`). Because I did not want to attach a paid billing card for a free student demo, I refactored `src/app/api/intake/route.ts` (`7ef5c35`) to read `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` from environment variables and pointed it to Google's OpenAI-compatible Gemini endpoint. When `gemini-2.5-flash` returned `404` for new keys, swapping to `gemini-3.5-flash-lite` (`f24cba4`) took a single config change.
2. **Dollar spend cap → Daily calls cap:** With a `$0` free-tier Gemini model, tracking a `$5/day` spend limit in `llm_usage` did not bound free-tier quota abuse. I switched the primary guard to `DAILY_CALLS_CAP=200` (`7ef5c35`) backed by Supabase (`ae2dee7`), while keeping `DAILY_SPEND_CAP_USD = 5.0` intact for paid models.
3. **Resend-only email → Optional free SMTP (`nodemailer`):** Resend's sandbox sender (`onboarding@resend.dev`) only delivers to my own verified email without a paid custom domain. Rather than leaving external graders unable to receive emails, I added an optional `$0` Gmail SMTP path via `nodemailer` (`1ddfb4a`) while keeping Resend and graceful lead-save fallback.

---

## 3. How the AI Intake Prompt Evolved
*(Draft — rewrite in your own words)*

TokenTrim uses an LLM in only one place: `POST /api/intake`, converting plain-English descriptions into structured `WorkloadLine` JSON. In early iterations (documented in `PROMPTS.md`), the prompt did not pass an explicit `modelId` allowlist or ask for `inferredFields`. As a result, the model returned human names like `"GPT-4"` or `"Claude Sonnet"` that failed pricing lookups, and returned percentages like `50` instead of `0.5` for `repeatedPrefixShare` and `batchEligibleShare`.

To fix this without letting the LLM touch cost math, I embedded the full `MODELS` allowlist directly in `INTAKE_SYSTEM_PROMPT`, added explicit `[0, 1]` range rules and mapping examples (e.g., GPT-4 → `openai-gpt-6.3-astra`), locked `temperature: 0.1` with `response_format: { type: "json_object" }`, and added `inferredFields` so the UI highlights any estimated numbers with yellow `Inferred` badges for user review. On the validation side (`src/lib/intake-schema.ts`), I clamped out-of-range shares to `[0, 1]`, rejected unknown `modelId` values, and separated `JSON.parse` into its own `try/catch` returning HTTP `422` (`7ef5c35`) instead of misreporting malformed model output as a `504` timeout.

---

## 4. How I Used AI Tools (and Where I Didn't Trust Them)
*(Draft — rewrite in your own words)*

I used **Antigravity** inside the IDE for code generation, refactoring, running Vitest/typecheck/build checks, and browser verification, and **Claude chat** for step-by-step planning, reviewing diffs, and auditing documentation consistency.

I deliberately did **not** trust AI for three things: (1) conducting customer conversations—I messaged people myself on LinkedIn and WhatsApp; (2) quote verification—I checked every quote in `CUSTOMER_CONVERSATIONS.md` verbatim against my original screenshots (catching issues like `2k` currency ambiguity, `"nope"` context, and participant anonymization); and (3) GTM and unit-economics assumptions—I reviewed every funnel number and labeled unvalidated buyer hypotheses honestly.

Reviewing AI-generated code caught four real bugs in this repo:
- `Llama 3.3 70B SpecDec` was initially placed in `frontier` instead of `mid`, which would have recommended it under `must_stay_frontier` (`aaa60b0`).
- `cacheWritePer1M` was missing from the cost engine, overstating caching savings (`aaa60b0`).
- DeepSeek off-peak pricing was treated as a 24-hour Batch API discount (`aaa60b0`).
- `POST /api/lead` called `increment_ip_rate_limit` with `p_hour_bucket` instead of `p_bucket_hour` (`bcd588f`), which would have blocked every lead submission in production.

---

## 5. Self-Ratings (`1–10`) — `TODO` (Fill In Yourself)
*(Draft — replace every `TODO` with your own honest score and 2–3 sentences in your own words)*

- **Product thinking & customer discovery:** `TODO / 10` — TODO (explain what worked in your 3 chats and what you'd do differently to reach `$1k–$20k/mo` API buyers).
- **Engineering & correctness:** `TODO / 10` — TODO (reflect on deterministic cost engine, `22` Vitest tests, RLS + fail-closed rate limiting, and live debugging).
- **GTM & unit economics:** `TODO / 10` — TODO (reflect on your funnel assumptions, `$1M ARR` math, and sensitivity check).
- **Communication & documentation:** `TODO / 10` — TODO (reflect on `ARCHITECTURE.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, and `BUILD_LOG.md`).
