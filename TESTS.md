# Automated Tests

**Total tests:** 22 unit tests across 6 Vitest files (`src/lib/__tests__/`).

## How to Run

```bash
npm test
```

Or run the full check suite:

```bash
npm run lint && npm run typecheck && npm test
```

---

## 1. Cost Engine Tests (`src/lib/__tests__/cost-engine.test.ts` — 8 tests)

| Test Name | What It Covers |
|---|---|
| `computes exact raw monthly spend from published token prices` | Verifies raw monthly spend math (`computeRawMonthlyCost`) against published per-1M input/output token rates. |
| `throws an explicit error for an unknown modelId instead of silently falling back` | Ensures `optimizeWorkloadLine()` throws `/Unknown modelId/` rather than silently defaulting to another model. |
| `downgrades classification workloads to a small model when cheapest_that_works is selected` | Confirms classification tasks downgrade to `small` tier models when `cheapest_that_works` is chosen. |
| `never downgrades agentic workloads to small 8B-class models` | Enforces the safety rule that `agentic` tasks cannot be downgraded to `small` models. |
| **`computes caching savings on the NEW recommended model (with cache write) and never double-counts`** | **Proves levers are not double-counted:** verifies caching math uses the recommended model's input/cache-write/cache-read prices and that `downgradeSavings + cachingSavings + batchSavings + routingSavings === monthlySavings`. |
| `never recommends Llama 70B SpecDec under must_stay_frontier and applies routing on DeepSeek-V4-Pro` | Verifies `must_stay_frontier` keeps workloads on `frontier` models, sets `batchSavings = 0` for DeepSeek (no 24h Batch API), and applies routing savings. |
| `applies Meterline 20% discount cleanly on top of optimised spend` | Checks that the 20% Meterline committed-use discount is applied on top of list-optimised spend without double-counting. |
| `honestly flags low-savings workloads (< $50/mo) and high-savings (> $1,000/mo)` | Verifies `isLowSavings` (`<$50/mo`) and `isHighSavings` (`>$1,000/mo`) threshold flags. |

---

## 2. LLM Output Validation Tests (`src/lib/__tests__/intake-schema.test.ts` — 4 tests)

| Test Name | What It Covers |
|---|---|
| `accepts a valid multi-line JSON payload from the LLM` | Verifies `validateIntakePayload()` accepts valid multi-line JSON and preserves `inferredFields`. |
| `rejects payloads with unsupported modelId or negative token counts` | Rejects unknown `modelId` strings and negative `requestsPerMonth` values. |
| `clamps repeatedPrefixShare and batchEligibleShare to [0, 1]` | Clamps out-of-range share numbers (`1.4`, `-0.2`) safely into `[0, 1]`. |
| `returns a clear error when LLM output is not valid JSON` | Verifies `parseAndValidateIntakeText()` fails cleanly when the model returns malformed/non-JSON text (supporting HTTP `422` handling). |

---

## 3. Other Tests (10 tests)

### Rate Limit & Daily Cap (`src/lib/__tests__/rate-limit.test.ts` — 3 tests)

| Test Name | What It Covers |
|---|---|
| `blocks requests once per-IP hourly limit is exceeded` | Verifies `checkIntakeGuard()` allows 15 requests/hour per hashed IP and returns `429` on the 16th request. |
| `blocks requests when daily $5 spend cap is reached` | Verifies `checkIntakeGuard()` blocks requests (`503`) once the daily spend cap is reached. |
| `fails closed when the usage store throws (Supabase unreachable)` | Confirms fail-closed behaviour (`allowed: false`, `503`) if the Supabase store throws an error. |

### Report Schema & ID (`src/lib/__tests__/report-schema.test.ts` — 3 tests)

| Test Name | What It Covers |
|---|---|
| `generates a 10-character alphanumeric id` | Confirms `generateReportId()` outputs a 10-character `[a-zA-Z0-9]` ID. |
| `accepts valid workload lines` | Confirms `reportRequestSchema` accepts valid `WorkloadLine[]` input. |
| `rejects unknown modelId` | Confirms `reportRequestSchema` rejects unknown `modelId` values before saving to Supabase. |

### Lead Route RPC (`src/lib/__tests__/lead-route.test.ts` — 1 test)

| Test Name | What It Covers |
|---|---|
| `calls increment_ip_rate_limit with p_ip_hash and p_bucket_hour` | Mocks Supabase client and verifies `POST /api/lead` calls `increment_ip_rate_limit` with the exact `p_ip_hash` and `p_bucket_hour` ISO timestamp arguments. |

### Email Delivery (`src/lib/__tests__/email.test.ts` — 3 tests)

| Test Name | What It Covers |
|---|---|
| `uses SMTP when SMTP_HOST, SMTP_USER, and SMTP_PASS are set` | Verifies `sendReportEmail()` prefers SMTP via `nodemailer` when SMTP credentials are configured, even if `RESEND_API_KEY` is also present. |
| `uses Resend when only RESEND_API_KEY is set` | Verifies `sendReportEmail()` falls back to Resend when SMTP env vars are absent. |
| `returns emailSent: false without throwing when transport fails` | Confirms `sendReportEmail()` catches transport errors and returns `{ emailSent: false, reason: "send_failed" }` so the lead-save request never fails. |
