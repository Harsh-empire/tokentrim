# TokenTrim — LLM Cost Optimizer

TokenTrim is a free web app built for Meterline that helps engineering teams and builders paying per-token LLM API bills see what they spend today and estimate how much they can save via model downgrades, prompt caching, 24-hour batch pricing, small-model routing, and committed-use discounts. If you only use flat subscriptions (like a `$20/month` plan) or free models, your bill will not change.

- **Live URL:** https://tokentrim-ten.vercel.app
- **Demo video:** https://drive.google.com/file/d/1tjeMWXskBmhTzVNYZ3Nf5tCONA09CZsY/view?usp=sharing

## Screenshots

### 1. Plain-English AI Intake & Inferred Fields
![Plain-English AI Intake](docs/screenshots/01-intake.png)

### 2. Optimization Results & Lever Breakdown
![Optimization Results](docs/screenshots/02-results.png)

### 3. Shareable Report Dynamic OG Image (`1200×630`)
![Dynamic OG Image](docs/screenshots/03-share-og.png)

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Run checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Deploy (Vercel + Supabase)

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the **SQL Editor** (creates `reports`, `leads`, `llm_usage`, `ip_rate_limits`, atomic RPCs, and explicit `service_role` grants with RLS enabled).
2. Import the repository into Vercel and add the environment variables listed below in **Project Settings → Environment Variables**.
3. Deploy from `main` (GitHub Actions CI runs `lint`, `typecheck`, and `vitest`, and `.github/workflows/keepalive.yml` pings `/api/health` daily to prevent Supabase free-tier inactivity pausing).

## Environment Variables

See `.env.example` for all required and optional keys:

- `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`: Configurable OpenAI-compatible provider for `POST /api/intake` (defaults to Google Gemini free tier via `https://generativelanguage.googleapis.com/v1beta/openai` + `gemini-3.5-flash-lite`; if `LLM_API_KEY` is omitted, AI intake gracefully falls back to the manual form).
- `DAILY_CALLS_CAP`: Daily intake call cap (default `200` for `$0` free-tier usage; restore a dollar spend cap if switching to a paid model).
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`: Server-only Supabase credentials (RLS enabled on all tables, no public policies).
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`: Optional free SMTP email delivery via `nodemailer` (e.g., Gmail App Password on port `465`). Preferred over Resend when set so external users can receive report links without a custom domain.
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`: Fallback transactional email delivery for `/api/lead` when SMTP is not configured.
- `NEXT_PUBLIC_APP_URL`: Canonical base URL for Open Graph / `metadataBase` tags (defaults to `https://tokentrim-ten.vercel.app`).

## Decisions

1. **LLM only for intake; deterministic TypeScript for all cost math:** LLMs hallucinate arithmetic and pricing, so `POST /api/intake` only parses plain English into validated JSON (`422` on invalid JSON) while `src/lib/cost-engine.ts` runs 100% deterministic sequential lever calculations (`downgrade -> caching -> batch -> routing -> Meterline 20%`).
2. **Free-tier Gemini via an OpenAI-compatible endpoint:** Using `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` keeps AI intake at `$0` today (`gemini-3.5-flash-lite`) while making a switch to OpenAI or Groq a single env-var change.
3. **Daily calls cap instead of a dollar cap for free-tier intake:** Since free-tier Gemini costs `$0`, `DAILY_CALLS_CAP=200` bounds abuse directly (while keeping `DAILY_SPEND_CAP_USD = 5.0` ready if switched to a paid model).
4. **Fail-closed Supabase rate limiting (`service_role` only, RLS enabled):** Storing hashed IP limits and daily counts in Supabase with atomic SQL RPCs ensures Vercel serverless cold starts cannot bypass limits; if Supabase is unreachable, intake fails closed and routes users to the manual form.
5. **Free Gmail SMTP (`nodemailer`) over Resend sandbox:** Without a custom domain, Resend's sandbox sender only delivers to the account owner's email; adding optional SMTP lets external users receive `/r/[id]` links at `$0` cost (limited to `~500` emails/day, may land in spam), while always saving the lead even if email fails.
