# Architecture

## 1. System Diagram

```mermaid
flowchart LR
  User["Browser UI (src/app/page.tsx)"] -->|"1. Plain-English text"| Intake["POST /api/intake"]
  Intake -->|"Check IP & daily cap (fail-closed)"| Supabase[("Supabase Postgres\n(RLS enabled, service_role only)")]
  Intake -->|"OpenAI-compatible JSON mode\n12s timeout"| LLM["Free-Tier Gemini\n(gemini-3.5-flash-lite)"]
  Intake -->|"2. Validated WorkloadLine[] + inferredFields"| User
  User -->|"3. User reviews/edits & clicks Calculate"| ReportAPI["POST /api/report"]
  ReportAPI -->|"Recompute deterministically"| Engine["Cost Engine\n(src/lib/cost-engine.ts)"]
  ReportAPI -->|"Save { id, lines, result }"| Supabase
  ReportAPI -->|"4. Return { id, report }"| User
  User -->|"5. Shareable link"| PublicPage["/r/[id] + /r/[id]/opengraph-image"]
  PublicPage -->|"Select id, result only (no leads)"| Supabase
  User -->|"6. Optional Lead Form"| LeadAPI["POST /api/lead"]
  LeadAPI -->|"Rate-limit + insert lead"| Supabase
  LeadAPI -->|"Send report link"| Resend["Resend Email API"]
```

---

## 2. Data Flow (Plain-English Input to Final Report)

1. **Plain-English Intake (`POST /api/intake`):**
   - The user types a workload description (up to `1,500` characters) and clicks **Extract Fields with AI**.
   - The server hashes the client IP with SHA-256 (`hashIp` in `src/lib/ip.ts`) and checks hourly IP + daily usage caps in Supabase (`checkIntakeGuard` in `src/lib/rate-limit.ts`).
   - If allowed, it calls the configured OpenAI-compatible `/chat/completions` endpoint (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`) with `response_format: { type: "json_object" }`.
   - `parseAndValidateIntakeText()` (`src/lib/intake-schema.ts`) parses the JSON (returning HTTP `422` if malformed), validates every `modelId` against `MODELS`, clamps shares to `[0, 1]`, and returns `lines` with `inferredFields`.
2. **User Review & Manual Form (`src/app/page.tsx`):**
   - Extracted lines populate the manual form, highlighting `inferredFields` so the user can inspect and adjust token counts, caching %, or quality tier before calculating. State is persisted in `localStorage`.
3. **Deterministic Cost Engine & Server Report (`POST /api/report`):**
   - Clicking **Calculate Savings** sends `lines` to `POST /api/report`.
   - The server validates `lines` with `zod` (`reportRequestSchema` in `src/lib/report-schema.ts`), **recomputes** `calculateWorkloadReport(lines)` on the server (never trusting client totals), generates a 10-character random ID, and inserts `{ id, lines, result }` into Supabase `reports`.
   - If `POST /api/report` is unavailable (`503`), the UI gracefully falls back to local `calculateWorkloadReport(lines)` so the calculator still works.
4. **Public Report & Dynamic OG Image (`/r/[id]` & `/r/[id]/opengraph-image`):**
   - `src/app/r/[id]/page.tsx` loads only `{ id, result }` from `reports` (never querying `leads`, `email`, or `company`) inside `<Suspense>` and renders `ResultsView` with a **Copy link** button.
   - `generateMetadata` and `src/app/r/[id]/opengraph-image.tsx` (`next/og` `ImageResponse`, `1200×630` PNG, no external fonts) generate social preview cards showing the annual savings headline.
5. **Lead Capture & Email (`POST /api/lead`):**
   - Shown only after results appear (`LeadCaptureForm.tsx`). Surfaces **"Talk to Meterline"** for `>$1,000/mo` savings (`isHighSavings`) and **"Tell me when prices drop for my stack"** for `<$50/mo` (`isLowSavings`).
   - Validates with `zod`, enforces per-IP hourly rate limits (`increment_ip_rate_limit`), saves to `leads` with `report_id`, and sends the `/r/[id]` link via Resend.

---

## 3. Why This Stack

- **Next.js 16 (App Router) + TypeScript:** Keeps UI, SSR public `/r/[id]` pages, dynamic `next/og` image generation, and API routes in one codebase with end-to-end type safety.
- **Supabase Postgres (with RLS + `service_role`):** Row-Level Security is enabled on all tables with zero public policies; all database reads/writes happen strictly in server routes using `SUPABASE_SERVICE_ROLE_KEY`, with atomic SQL RPCs (`increment_llm_usage`, `increment_ip_rate_limit`) to avoid race conditions.
- **Free-Tier Gemini via OpenAI-Compatible Endpoint:** Intake is the only AI feature, configured via `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` (`gemini-3.5-flash-lite`), keeping AI intake at `$0` while making a switch to any paid provider a one-line env-var change.
- **Resend + Vercel:** Zero-ops deployment with automatic GitHub CI previews and simple transactional email API.

---

## 4. How LLM Cost and Latency Are Bounded

- **Max input length:** `MAX_INTAKE_INPUT_CHARS = 1500` (returns HTTP `400` if empty or over 1,500 chars).
- **Per-IP rate limit:** `15` requests/hour per SHA-256 hashed IP stored in Supabase `ip_rate_limits` (returns HTTP `429`: `"Rate limit reached (15 AI extractions/hour). Please use the manual form below."`).
- **Daily cap:** `DAILY_CALLS_CAP` defaults to `200` calls/day (plus `$5.00/day` `DAILY_SPEND_CAP_USD` when using paid models) stored in `llm_usage`.
- **Timeout & token limits:** `AbortController` aborts upstream LLM calls at `12,000ms` (`504`), with `max_tokens: 900` and `temperature: 0.1`.
- **Fail-closed behaviour & user fallbacks:**
  - If Supabase is unreachable during the guard check, `checkIntakeGuard()` fails closed (`503`: `"AI intake is temporarily unavailable. Please use the manual workload form below."`) and skips the LLM call.
  - Missing `LLM_API_KEY` returns `503` (`"AI intake is turned off (no LLM_API_KEY configured). Please fill out the manual form below."`).
  - Upstream `429` returns `429` (`"Free-tier AI rate limit reached right now. Please use the manual workload form below."`).
  - Malformed model JSON returns `422` (`"AI output was not valid JSON. Please use the manual form."`).
  - Every failure sets `fallbackToManual: true` so the user can always complete the manual form without losing work.

---

## 5. What I Would Change for 10,000 Reports/Day

1. **Move rate limiting to Redis/Upstash:** Replacing the per-request Postgres `increment_ip_rate_limit` RPC with sliding-window counters in Redis typically lowers per-request rate-limit latency and avoids write contention on Postgres.
2. **Cache `/r/[id]` and OG images at the edge:** Reports are immutable once created, so adding `Cache-Control: public, max-age=31536000, immutable` on `/r/[id]/opengraph-image` and caching report reads with `"use cache"` eliminates repeated Supabase queries for shared links.
3. **Queue transactional emails:** Offload Resend calls in `/api/lead` to a background queue (e.g., Inngest/QStash) with retries so slow email API responses never block the user's form submission.
4. **LLM intake scaling:** Move `POST /api/intake` to a paid tier or multi-provider fallback (Gemini -> OpenAI/Groq) with a strict `$5/day` dollar cap so free-tier RPM limits don't throttle traffic spikes.

---

## 6. Known Limitations

- **Email delivery trade-offs (free SMTP / Resend sandbox):** Because no custom sending domain is purchased, TokenTrim supports free SMTP (`nodemailer` over port `465`, e.g., Gmail App Password, chosen so external users can receive emails at `$0` cost; limited to `~500` emails/day and may land in spam) and falls back to Resend (`onboarding@resend.dev` sandbox, which only delivers to the account owner's verified email). If email delivery fails, `/api/lead` still saves the lead to Supabase (`200`) and displays a friendly notice asking the user to use the **Copy link** button.
- **Free-tier LLM quotas:** `gemini-3.5-flash-lite` free tier has lower requests-per-minute limits under burst traffic; users fall back to the manual form when `429` occurs.
- **No user accounts:** Form drafts are saved in browser `localStorage` only, and users access saved reports via their unique `/r/[id]` URL rather than a login dashboard.
- **Free-tier Supabase inactivity pause:** Supabase free-tier projects pause after 7 days of inactivity, which would cause fail-closed `503` responses on intake, report saving, and lead capture; a daily GitHub Actions cron workflow (`.github/workflows/keepalive.yml`) pings `/api/health` to keep the database active.
- **Synthetic/list-price benchmark assumptions:** Savings calculations use published list token prices and fixed heuristic assumptions (e.g., `25%` cache-write refresh overhead `CACHE_WRITE_REFRESH_SHARE = 0.25`) documented in `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
