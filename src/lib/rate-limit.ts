/**
 * Rate-limit and daily budget configuration for LLM intake.
 * Note: For free-tier providers ($0 cost), DAILY_CALLS_CAP enforces a hard daily call cap.
 * If a paid model is configured, INTAKE_MODEL_INPUT_PRICE_PER_M and
 * INTAKE_MODEL_OUTPUT_PRICE_PER_M must match LLM_MODEL so DAILY_SPEND_CAP_USD ($5/day) is accurate.
 */

export const MAX_INTAKE_INPUT_CHARS = 1500;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
export const RATE_LIMIT_MAX_REQUESTS = 15; // 15 intake requests / hour / IP
export const DAILY_SPEND_CAP_USD = 5.0; // Hard $5/day spend cap for paid models
export const DEFAULT_DAILY_CALLS_CAP = 200; // Hard daily call cap for free-tier models

// Must match LLM_MODEL (default: gpt-4o-mini list equivalent if paid; $0 on free tier)
export const INTAKE_MODEL_INPUT_PRICE_PER_M = 0.15;
export const INTAKE_MODEL_OUTPUT_PRICE_PER_M = 0.6;

export function getDailyCallsCap(): number {
  const raw = Number(process.env.DAILY_CALLS_CAP);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : DEFAULT_DAILY_CALLS_CAP;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const ipBuckets = new Map<string, RateBucket>();
let currentDayKey = new Date().toISOString().slice(0, 10);
let dailySpendUsd = 0;
let dailyCalls = 0;

export function checkAndRecordMemoryRateLimit(ipHash: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  const bucket = ipBuckets.get(ipHash);
  if (!bucket || now >= bucket.resetAt) {
    ipBuckets.set(ipHash, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true };
  }
  if (bucket.count >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }
  bucket.count += 1;
  return { allowed: true };
}

export function canSpendInMemory(estimatedCostUsd: number): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== currentDayKey) {
    currentDayKey = today;
    dailySpendUsd = 0;
    dailyCalls = 0;
  }
  return (
    dailyCalls + 1 <= getDailyCallsCap() &&
    dailySpendUsd + estimatedCostUsd <= DAILY_SPEND_CAP_USD
  );
}

export function recordSpendInMemory(actualCostUsd: number): void {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== currentDayKey) {
    currentDayKey = today;
    dailySpendUsd = 0;
    dailyCalls = 0;
  }
  dailyCalls += 1;
  dailySpendUsd += Math.max(0, actualCostUsd);
}
