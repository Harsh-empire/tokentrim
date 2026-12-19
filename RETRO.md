# Retrospective (Draft — Rewrite in Your Own Words)

## 1. Hardest Bug I Hit
*(Draft — rewrite in your own words)*

The hardest debugging chain happened right after wiring Supabase and deploying Day 3 to Vercel (`tokentrim-ten.vercel.app`). On initial live end-to-end testing, all three backend routes (`/api/intake`, `/api/report`, and `/api/lead`) returned HTTP `503`. At first I suspected missing Vercel environment variables or an unmigrated schema, because `POST /api/report` and `POST /api/lead` returned `"Could not save report"` and `"Could not save your request"`. However, `/api/lead` was actually getting past the `increment_ip_rate_limit` RPC call and failing only on `supabase.from("leads").insert(...)`.

Running a direct diagnostic query against Supabase revealed Postgres error `42501: permission denied for table reports`. The `SECURITY DEFINER` RPC functions worked, but direct PostgREST inserts from `service_role` failed because the raw SQL schema had not granted `SELECT`/`INSERT`/`UPDATE` on the tables to `service_role`. Adding explicit `GRANT` statements in `supabase/schema.sql` (`1ffb546`), running them in the Supabase SQL Editor, and later revoking `PUBLIC`/`anon`/`authenticated` execute privileges on the RPCs (`23a6a09`) fixed all `503`s. Immediately after, `/r/[id]/opengraph-image` returned HTTP `500` on live production: testing locally showed `next/og` (Satori) threw an error because `Free LLM Cost Optimizer • Report #{id}` had two JSX child nodes inside a `<div>` without `display: "flex"`. Adding `display: "flex"` and a single template string (`c39f0cf`) resolved it to `200 image/png`.

---

## 2. Decisions I Reversed
*(Draft — rewrite in your own words)*

I reversed three key architectural decisions between Day 2 and Day 5 as real deployment constraints surfaced:

1. **Hardcoded OpenAI intake → Configurable free-tier LLM provider:** Originally `POST /api/intake` was wired to OpenAI (`gpt-4o-mini`). Because I did not want to attach a paid billing card for a free student demo, I refactored `src/app/api/intake/route.ts` (`e8ce547`) to read `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` from environment variables and pointed it to Google's OpenAI-compatible Gemini endpoint. When `gemini-2.5-flash` returned `404` for new keys, swapping to `gemini-3.5-flash-lite` (`1ffb546`) took a single config change.
2. **Dollar spend cap → Daily calls cap:** With a `$0` free-tier Gemini model, tracking a `$5/day` spend limit in `llm_usage` did not bound free-tier quota abuse. I switched the primary guard to `DAILY_CALLS_CAP=200` (`e8ce547`) backed by Supabase (`bc6e623`), while keeping `DAILY_SPEND_CAP_USD = 5.0` intact for paid models.
3. **Resend-only email → Optional free SMTP (`nodemailer`):** Resend's sandbox sender (`onboarding@resend.dev`) only delivers to my own verified email without a paid custom domain. Rather than leaving external graders unable to receive emails, I added an optional `$0` Gmail SMTP path via `nodemailer` (`84f8500`) while keeping Resend and graceful lead-save fallback.

---

## 3. How the AI Intake Prompt Evolved
*(Draft — rewrite in your own words)*

TokenTrim uses an LLM in only one place: `POST /api/intake`, converting plain-English descriptions into structured `WorkloadLine` JSON. In early iterations (documented in `PROMPTS.md`), the prompt did not pass an explicit `modelId` allowlist or ask for `inferredFields`. `PROMPTS.md` records that early prompts returned human model names like `"GPT-4"` or `"Claude Sonnet"` instead of canonical IDs, and returned percentages as `50` instead of `0.5` (`TODO`: add the exact raw sample input sentence from that early run if available).

To fix this without letting the LLM touch cost math, I embedded the full `MODELS` allowlist directly in `INTAKE_SYSTEM_PROMPT`, added explicit `[0, 1]` range rules and mapping examples (e.g., GPT-4 → `openai-gpt-6.3-astra`), locked `temperature: 0.1` with `response_format: { type: "json_object" }`, and added `inferredFields` so the UI highlights any estimated numbers with yellow `Inferred` badges for user review. On the validation side (`src/lib/intake-schema.ts`), I clamped out-of-range shares to `[0, 1]`, rejected unknown `modelId` values, and separated `JSON.parse` into its own `try/catch` returning HTTP `422` (`e8ce547`) instead of misreporting malformed model output as a `504` timeout.

---

## 4. How I Used AI Tools (and Where I Didn't Trust Them)
*(Draft — rewrite in your own words)*

I used **Antigravity** inside the IDE for code generation, refactoring, running Vitest/typecheck/build checks, and browser verification, and **Claude chat** for step-by-step planning, reviewing diffs, and auditing documentation consistency.

I deliberately did **not** trust AI for three things: (1) conducting customer conversations—I messaged people myself on LinkedIn and WhatsApp; (2) quote verification—I checked every quote in `CUSTOMER_CONVERSATIONS.md` verbatim against my original screenshots (catching issues like `2k` currency ambiguity, `"nope"` context, and participant anonymization); and (3) GTM and unit-economics assumptions—I reviewed every funnel number and labeled unvalidated buyer hypotheses honestly.

Reviewing AI-generated code caught four real bugs in this repo:
- `Llama 3.3 70B SpecDec` was initially placed in `frontier` instead of `mid`, which would have recommended it under `must_stay_frontier` (`5cb61a4`).
- `cacheWritePer1M` was missing from the cost engine, overstating caching savings (`5cb61a4`).
- DeepSeek off-peak pricing was treated as a 24-hour Batch API discount (`5cb61a4`).
- `POST /api/lead` called `increment_ip_rate_limit` with `p_hour_bucket` instead of `p_bucket_hour` (`72f9a76`), which would have blocked every lead submission in production.

---

## 5. Self-Ratings (`1–10`) — `TODO` (Fill In Yourself)
*(Draft — replace every `TODO` score with your own rating and rewrite the reasoning in your own words)*

- **Discipline:** `TODO / 10` — I stayed within scope by keeping cost calculations deterministic in TypeScript, writing unit tests before trusting changes, and shipping incremental commits across five days while honestly logging batched sessions and assumptions.
- **Code quality:** `TODO / 10` — The codebase separates pricing data, deterministic cost math, schema validation, rate limiting, and email transport into small, typed modules covered by 22 Vitest tests, strict ESLint, and `next typegen && tsc --noEmit`.
- **Design sense:** `TODO / 10` — The UI keeps Plain-English intake optional, highlights `Inferred` fields clearly, surfaces honest `<$50` and `>$1,000` banners, and adds a collapsible pricing-source trust panel without cluttering the form.
- **Problem-solving:** `TODO / 10` — When live deployment hit `42501` Supabase permissions, a deprecated Gemini model ID, a Satori `500` on OG images, and Resend sandbox limits, I diagnosed each root cause directly and shipped targeted fixes.
- **Product thinking:** `TODO / 10` — Interviewing builders on flat `$20/month` plans and one pay-per-use `n8n` user led me to clarify who TokenTrim is for, explain batch/caching in plain English, and treat the `$1k–$20k/month` startup buyer as an unvalidated hypothesis.
