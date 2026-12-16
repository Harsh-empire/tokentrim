import { describe, expect, it } from "vitest";
import {
  CACHE_WRITE_REFRESH_SHARE,
  METERLINE_COMMITTED_DISCOUNT,
  WorkloadLine,
  calculateWorkloadReport,
  computeRawMonthlyCost,
  optimizeWorkloadLine,
} from "../cost-engine";
import { findModelById } from "../models";

describe("cost-engine", () => {
  it("computes exact raw monthly spend from published token prices", () => {
    const astra = findModelById("openai-gpt-6.3-astra")!;
    const cost = computeRawMonthlyCost(astra, 100_000, 1_000, 500);
    expect(cost).toBeCloseTo(2800, 5);
  });

  it("throws an explicit error for an unknown modelId instead of silently falling back", () => {
    const badLine: WorkloadLine = {
      id: "err",
      label: "Invalid",
      modelId: "non-existent-model",
      requestsPerMonth: 1_000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    };

    expect(() => optimizeWorkloadLine(badLine)).toThrow(/Unknown modelId/);
  });

  it("downgrades classification workloads to a small model when cheapest_that_works is selected", () => {
    const line: WorkloadLine = {
      id: "1",
      label: "Ticket Tagger",
      modelId: "openai-gpt-6.3-astra",
      requestsPerMonth: 200_000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    };

    const result = optimizeWorkloadLine(line);
    expect(result.recommendedModel.tier).toBe("small");
    expect(result.levers.downgradeSavings).toBeGreaterThan(0);
    expect(result.optimisedMonthlyCost).toBeLessThan(result.currentMonthlyCost);
  });

  it("never downgrades agentic workloads to small 8B-class models", () => {
    const line: WorkloadLine = {
      id: "2",
      label: "Agentic Planner",
      modelId: "openai-gpt-6.3-astra",
      requestsPerMonth: 50_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: "agentic",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    };

    const result = optimizeWorkloadLine(line);
    expect(result.recommendedModel.tier).not.toBe("small");
  });

  it("computes caching savings on the NEW recommended model (with cache write) and never double-counts", () => {
    // 40,000 requests * 2,000 input = 80M input tokens; 50% repeated prefix = 40M cached tokens
    const line: WorkloadLine = {
      id: "3",
      label: "Support Bot",
      modelId: "openai-gpt-6.3-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.5,
      batchEligibleShare: 0,
    };

    const result = optimizeWorkloadLine(line);
    const rec = result.recommendedModel;
    expect(rec.id).not.toBe("openai-gpt-6.3-astra");

    // Verify caching math uses the recommended model's input/write/read prices
    if (rec.cachedInputPer1M !== null) {
      const writeRate = rec.cacheWritePer1M ?? rec.inputPer1M;
      const effectiveCachedRate =
        CACHE_WRITE_REFRESH_SHARE * writeRate +
        (1 - CACHE_WRITE_REFRESH_SHARE) * rec.cachedInputPer1M;
      const expectedCachingSavings =
        80 * 0.5 * (rec.inputPer1M - effectiveCachedRate);
      expect(result.levers.cachingSavings).toBeCloseTo(
        expectedCachingSavings,
        6
      );
    } else {
      expect(result.levers.cachingSavings).toBe(0);
    }

    // Sequential levers must sum exactly to list-price savings
    const sumOfLevers =
      result.levers.downgradeSavings +
      result.levers.cachingSavings +
      result.levers.batchSavings +
      result.levers.routingSavings;
    expect(sumOfLevers).toBeCloseTo(result.monthlySavings, 6);
  });

  it("never recommends Llama 70B SpecDec under must_stay_frontier and applies routing on DeepSeek-V4-Pro", () => {
    const line: WorkloadLine = {
      id: "4",
      label: "Frontier Chat",
      modelId: "deepseek-v4-pro",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0.5,
    };

    const result = optimizeWorkloadLine(line);
    expect(result.recommendedModel.id).toBe("deepseek-v4-pro");
    expect(result.recommendedModel.tier).toBe("frontier");
    // DeepSeek has no 24h Batch API, so batchSavings must be 0
    expect(result.levers.batchSavings).toBe(0);
    expect(result.levers.routingSavings).toBeGreaterThan(0);
  });

  it("applies Meterline 20% discount cleanly on top of optimised spend", () => {
    const line: WorkloadLine = {
      id: "5",
      label: "RAG QA",
      modelId: "anthropic-claude-opus-5.5",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 400,
      taskType: "rag_qa",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.4,
      batchEligibleShare: 0,
    };

    const report = calculateWorkloadReport([line]);
    expect(report.totalWithMeterlineMonthlyCost).toBeCloseTo(
      report.totalOptimisedMonthlyCost * (1 - METERLINE_COMMITTED_DISCOUNT),
      6
    );
    expect(report.totalMonthlySavingsWithMeterline).toBeCloseTo(
      report.totalCurrentMonthlyCost - report.totalWithMeterlineMonthlyCost,
      6
    );
  });

  it("honestly flags low-savings workloads (< $50/mo) and high-savings (> $1,000/mo)", () => {
    const tinyLine: WorkloadLine = {
      id: "6",
      label: "Hobby Script",
      modelId: "openai-gpt-6-luna",
      requestsPerMonth: 5_000,
      avgInputTokens: 500,
      avgOutputTokens: 200,
      taskType: "chat",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    };

    const tinyReport = calculateWorkloadReport([tinyLine]);
    expect(tinyReport.isLowSavings).toBe(true);
    expect(tinyReport.isHighSavings).toBe(false);

    const bigLine: WorkloadLine = {
      ...tinyLine,
      id: "7",
      modelId: "openai-gpt-6.3-astra",
      requestsPerMonth: 150_000,
    };
    const bigReport = calculateWorkloadReport([bigLine]);
    expect(bigReport.isHighSavings).toBe(true);
    expect(bigReport.isLowSavings).toBe(false);
  });
});
