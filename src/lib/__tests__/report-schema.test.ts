import { describe, expect, it } from "vitest";
import { generateReportId, reportRequestSchema } from "../report-schema";

describe("report-schema", () => {
  it("generates a 10-character alphanumeric id", () => {
    const id = generateReportId();
    expect(id).toMatch(/^[a-zA-Z0-9]{10}$/);
  });

  it("accepts valid workload lines", () => {
    const parsed = reportRequestSchema.safeParse({
      lines: [
        {
          id: "line-1",
          label: "Support Chat",
          modelId: "openai-gpt-6.3-astra",
          requestsPerMonth: 40000,
          avgInputTokens: 1200,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.5,
          batchEligibleShare: 0,
        },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects unknown modelId", () => {
    const parsed = reportRequestSchema.safeParse({
      lines: [
        {
          id: "line-1",
          label: "Support Chat",
          modelId: "non-existent-model",
          requestsPerMonth: 40000,
          avgInputTokens: 1200,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.5,
          batchEligibleShare: 0,
        },
      ],
    });
    expect(parsed.success).toBe(false);
  });
});
