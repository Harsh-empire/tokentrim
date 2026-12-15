import { describe, expect, it } from "vitest";
import {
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
    // 100k requests * 1000 input = 100M input ($8/1M = $800)
    // 100k requests * 500 output = 50M output ($40/1M = $2000) -> $2800
    const cost = computeRawMonthlyCost(astra, 100_000, 1_000, 500);
    expect(cost).toBeCloseTo(2800, 5);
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

  it("does not double-count caching savings on a replaced model", () => {
    const line: WorkloadLine = {
      id: "3",
      label: "Support Bot",
      modelId: "openai-gpt-6.3-astra", // $8/1M input
      requestsPerMonth: 40_000,
      avgInputTokens: 2_000, // 80M input tokens/mo
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.5, // 40M cached tokens
      batchEligibleShare: 0.5,
    };

    const result = optimizeWorkloadLine(line);
    // Sum of sequential levers must equal total monthly savings (no overlap/double-count)
    const sumOfLevers =
      result.levers.downgradeSavings +
      result.levers.cachingSavings +
      result.levers.batchSavings +
      result.levers.routingSavings;

    expect(sumOfLevers).toBeCloseTo(result.monthlySavings, 6);
    expect(result.optimisedMonthlyCost).toBeCloseTo(
      result.currentMonthlyCost - sumOfLevers,
      6
    );
    // Also verify caching + batch did not push cost below 0
    expect(result.optimisedMonthlyCost).toBeGreaterThan(0);
  });

  it("applies routing savings when must_stay_frontier is required on chat", () => {
    const line: WorkloadLine = {
      id: "4",
      label: "Frontier Chat",
      modelId: "groq-llama-3.3-70b-specdec",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    };

    const result = optimizeWorkloadLine(line);
    expect(result.recommendedModel.id).toBe("groq-llama-3.3-70b-specdec");
    expect(result.levers.downgradeSavings).toBe(0);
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
