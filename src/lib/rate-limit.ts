/**
 * Simple in-memory IP rate limiter + daily USD spend cap for serverless routes.
 * Note: In multi-instance production, back this with Redis / Upstash; documented in ARCHITECTURE.md.
 */

interface RateBucket {
  count: number;
  resetAt: number;
}

const ipBuckets = new Map<string, RateBucket>();

let currentDayKey = new Date().toISOString().slice(0, 10);
let dailySpendUsd = 0;

export const MAX_INTAKE_INPUT_CHARS = 1500;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
export const RATE_LIMIT_MAX_REQUESTS = 15; // 15 intake requests / hour / IP
export const DAILY_SPEND_CAP_USD = 5.0; // Hard $5/day spend cap

export function checkAndRecordRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  const bucket = ipBuckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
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

export function canSpendToday(estimatedCostUsd: number): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== currentDayKey) {
    currentDayKey = today;
    dailySpendUsd = 0;
  }
  return dailySpendUsd + estimatedCostUsd <= DAILY_SPEND_CAP_USD;
}

export function recordSpendToday(actualCostUsd: number): void {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== currentDayKey) {
    currentDayKey = today;
    dailySpendUsd = 0;
  }
  dailySpendUsd += Math.max(0, actualCostUsd);
}

export function getDailySpendUsd(): number {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== currentDayKey) {
    currentDayKey = today;
    dailySpendUsd = 0;
  }
  return dailySpendUsd;
}
