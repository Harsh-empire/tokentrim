import { describe, expect, it } from "vitest";
import {
  DAILY_SPEND_CAP_USD,
  RATE_LIMIT_MAX_REQUESTS,
  UsageStore,
  checkIntakeGuard,
} from "../rate-limit";

function makeMemoryStore(initialCalls = 0, initialSpend = 0): UsageStore {
  const ipCounts = new Map<string, number>();
  let calls = initialCalls;
  let spendUsd = initialSpend;
  return {
    async incrementIpCalls(ipHash, bucketHourIso) {
      const key = `${ipHash}:${bucketHourIso}`;
      const next = (ipCounts.get(key) ?? 0) + 1;
      ipCounts.set(key, next);
      return next;
    },
    async getDailyUsage() {
      return { calls, spendUsd };
    },
    async incrementDailyUsage(_day, costUsd) {
      calls += 1;
      spendUsd += costUsd;
      return { calls, spendUsd };
    },
  };
}

describe("rate-limit & daily cap", () => {
  it("blocks requests once per-IP hourly limit is exceeded", async () => {
    const store = makeMemoryStore();
    for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
      const res = await checkIntakeGuard("ip-hash-1", 0.001, store);
      expect(res.allowed).toBe(true);
    }
    const blocked = await checkIntakeGuard("ip-hash-1", 0.001, store);
    expect(blocked.allowed).toBe(false);
    expect(blocked.status).toBe(429);
  });

  it("blocks requests when daily $5 spend cap is reached", async () => {
    const store = makeMemoryStore(10, DAILY_SPEND_CAP_USD);
    const res = await checkIntakeGuard("ip-hash-2", 0.001, store);
    expect(res.allowed).toBe(false);
    expect(res.status).toBe(503);
  });

  it("fails closed when the usage store throws (Supabase unreachable)", async () => {
    const failingStore: UsageStore = {
      async incrementIpCalls() {
        throw new Error("Connection refused");
      },
      async getDailyUsage() {
        throw new Error("Connection refused");
      },
      async incrementDailyUsage() {
        throw new Error("Connection refused");
      },
    };
    const res = await checkIntakeGuard("ip-hash-3", 0.001, failingStore);
    expect(res.allowed).toBe(false);
    expect(res.status).toBe(503);
  });
});
