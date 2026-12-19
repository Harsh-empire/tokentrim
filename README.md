# TokenTrim — LLM Cost Optimizer

TokenTrim is a free web app built for Meterline that helps engineering teams and founders see what they spend on LLM APIs today and how much they can save via model downgrades, prompt caching, batch pricing, routing, and committed-use discounts.

- **Live URL:** https://tokentrim-ten.vercel.app
- **Status:** Day 3 full-stack features complete (cost engine, Plain-English intake, Supabase RLS persistence, shareable `/r/[id]` reports with dynamic OG image, and lead capture with Resend email).

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Environment Variables

See `.env.example` for all required and optional keys:

- `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`: Configurable OpenAI-compatible provider for `POST /api/intake` (defaults to Google Gemini free tier via `https://generativelanguage.googleapis.com/v1beta/openai` + `gemini-3.5-flash-lite`; if `LLM_API_KEY` is omitted, AI intake gracefully falls back to the manual form).
- `DAILY_CALLS_CAP`: Daily intake call cap (default `200` for `$0` free-tier usage; restore a dollar spend cap if switching to a paid model).
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`: Server-only Supabase credentials (RLS enabled on all tables, no public policies).
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`: Optional free SMTP email delivery via `nodemailer` (e.g., Gmail App Password on port `465`). Preferred over Resend when set so external users can receive report links without a custom domain.
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`: Fallback transactional email delivery for `/api/lead` when SMTP is not configured.

Run checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```
