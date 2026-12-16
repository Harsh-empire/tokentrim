import { getSupabaseServerClient } from "./supabase";

/**
 * Persistent Supabase-backed rate limit & daily spend/call cap for LLM intake.
 * Fails closed: if Supabase is configured but unreachable, LLM intake is skipped
 * and the user falls back to the manual form.
 */

export const MAX_INTAKE_INPUT_CHARS = 1500;
export const RATE_LIMIT_MAX_REQUESTS = 15; // 15 requests / hour / hashed IP
export const DAILY_SPEND_CAP_USD = 5.0; // Hard $5/day spend cap
export const DEFAULT_DAILY_CALLS_CAP = 200; // Hard daily call cap for free-tier models

// Must match LLM_MODEL (used for conservative spend tracking on paid models)
export const INTAKE_MODEL_INPUT_PRICE_PER_M = 0.15;
export const INTAKE_MODEL_OUTPUT_PRICE_PER_M = 0.6;

export function getDailyCallsCap(): number {
  const raw = Number(process.env.DAILY_CALLS_CAP);
  return Number.isFinite(raw) && raw > 0
    ? Math.floor(raw)
    : DEFAULT_DAILY_CALLS_CAP;
}

export function getHourBucketIso(now = new Date()): string {
  const d = new Date(now);
  d.setUTCMinutes(0, 0, 0);
  return d.toISOString();
}

export function getTodayDateStr(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export interface UsageStore {
  incrementIpCalls(ipHash: string, bucketHourIso: string): Promise<number>;
  getDailyUsage(day: string): Promise<{ calls: number; spendUsd: number }>;
  incrementDailyUsage(
    day: string,
    costUsd: number
  ): Promise<{ calls: number; spendUsd: number }>;
}

const supabaseUsageStore: UsageStore = {
  async incrementIpCalls(ipHash: string, bucketHourIso: string) {
    const sb = getSupabaseServerClient();
    if (!sb) throw new Error("Supabase not configured");
    const { data, error } = await sb.rpc("increment_ip_rate_limit", {
      p_ip_hash: ipHash,
      p_bucket_hour: bucketHourIso,
    });
    if (error || typeof data !== "number") {
      throw new Error(error?.message || "Failed to increment IP rate limit");
    }
    return data;
  },

  async getDailyUsage(day: string) {
    const sb = getSupabaseServerClient();
    if (!sb) throw new Error("Supabase not configured");
    const { data, error } = await sb
      .from("llm_usage")
      .select("calls, spend_usd")
      .eq("day", day)
      .maybeSingle();
    if (error) {
      throw new Error(error.message);
    }
    return {
      calls: Number(data?.calls ?? 0),
      spendUsd: Number(data?.spend_usd ?? 0),
    };
  },

  async incrementDailyUsage(day: string, costUsd: number) {
    const sb = getSupabaseServerClient();
    if (!sb) throw new Error("Supabase not configured");
    const { data, error } = await sb.rpc("increment_llm_usage", {
      p_day: day,
      p_cost: costUsd,
    });
    if (error) {
      throw new Error(error.message);
    }
    const row = Array.isArray(data) ? data[0] : data;
    return {
      calls: Number(row?.calls ?? 0),
      spendUsd: Number(row?.spend_usd ?? 0),
    };
  },
};

export interface IntakeGuardResult {
  allowed: boolean;
  reason?: string;
  status?: number;
}

/**
 * Checks per-IP hourly rate limit and daily calls/$5 spend cap using Supabase.
 * Fails closed on DB errors so an unreachable store never leaks uncapped LLM spend.
 */
export async function checkIntakeGuard(
  ipHash: string,
  estimatedCostUsd: number,
  store: UsageStore = supabaseUsageStore
): Promise<IntakeGuardResult> {
  try {
    const bucketHour = getHourBucketIso();
    const ipCalls = await store.incrementIpCalls(ipHash, bucketHour);
    if (ipCalls > RATE_LIMIT_MAX_REQUESTS) {
      return {
        allowed: false,
        status: 429,
        reason: "Rate limit exceeded. Please use the manual workload form below.",
      };
    }

    const today = getTodayDateStr();
    const usage = await store.getDailyUsage(today);
    if (
      usage.calls + 1 > getDailyCallsCap() ||
      usage.spendUsd + estimatedCostUsd > DAILY_SPEND_CAP_USD
    ) {
      return {
        allowed: false,
        status: 503,
        reason:
          "Daily AI intake budget/call cap reached. Please use the manual workload form below.",
      };
    }

    return { allowed: true };
  } catch {
    // Fail closed: skip LLM call if Supabase is unconfigured or unreachable
    return {
      allowed: false,
      status: 503,
      reason:
        "AI intake is temporarily unavailable. Please use the manual workload form below.",
    };
  }
}

export async function recordIntakeUsage(
  actualCostUsd: number,
  store: UsageStore = supabaseUsageStore
): Promise<void> {
  try {
    await store.incrementDailyUsage(getTodayDateStr(), actualCostUsd);
  } catch {
    // Best-effort recording after guard already passed
  }
}
