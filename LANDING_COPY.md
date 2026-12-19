# Landing Page Copy

- **Hero Headline (7 words, max 10):**
  `Cut your LLM API bill without guessing.`
- **Subheadline (20 words, max 25):**
  `Describe your workload or enter usage to see estimated savings from model downgrades, caching, batching, and routing—no login required.`
- **Primary CTA:**
  `Calculate Savings`
- **Social Proof Block (mocked for demo):**
  `Built for teams spending $1k–$20k/mo on OpenAI, Anthropic, and Gemini — 42% average list-price reduction across sample workloads (mocked for demo).`

---

## FAQ (5 Questions)

### 1. Is my data stored?
- **Saved reports:** When you click **Calculate Savings**, `POST /api/report` stores your workload lines (`lines`) and computed report (`result`) under a random 10-character ID in Supabase (`reports`) so your `/r/[id]` share link works. Public `/r/[id]` pages never load or display email or company data.
- **Lead form:** If you submit the optional email form after results, `POST /api/lead` stores `report_id`, `email`, `company`, `role`, and `spend_band` in Supabase (`leads`).
- **AI intake:** If you use Plain-English extraction, `POST /api/intake` sends only your description text to Google's Gemini API (free tier, which may use inputs to improve Google products—don't paste secrets or personal data) and logs a SHA-256 hashed IP and daily usage count in Supabase (`ip_rate_limits` and `llm_usage`).
- **Browser storage & retention:** Your form draft stays in your browser's `localStorage`. There is **no deletion policy yet**.

### 2. How accurate is this?
All figures are **estimates** computed deterministically from published per-1M-token list prices (`PRICING_SOURCES.md`, checked `2026-12-15`), not billing guarantees. Prompt caching assumes a `5%` cache-write refresh overhead, `must_stay_frontier` routing assumes `35%` of easy prompts route to a small model, Meterline assumes a `20%` committed-use discount, and model tier placements involve engineering judgment.

### 3. Who is TokenTrim for?
TokenTrim is built for teams and builders paying per-token LLM API bills. If you only use a flat subscription (such as a `$20/month` plan) or free-tier models, your bill will not change.

### 4. Does it work if AI intake is unavailable?
Yes. Plain-English AI extraction is optional and capped daily. All cost math runs deterministically in TypeScript without any LLM call, and every failure falls back cleanly to the manual form.

### 5. How does Meterline's extra 20% discount work?
TokenTrim separates list-price optimizations (model downgrades, caching, batching, routing) from Meterline's `-20%` committed-use rate so you can see both independently.
