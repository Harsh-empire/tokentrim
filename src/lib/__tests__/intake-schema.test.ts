import { describe, expect, it } from "vitest";
import {
  parseAndValidateIntakeText,
  validateIntakePayload,
} from "../intake-schema";

describe("intake-schema validation", () => {
  it("accepts a valid multi-line JSON payload from the LLM", () => {
    const raw = {
      lines: [
        {
          label: "Support Bot",
          modelId: "openai-gpt-6.3-astra",
          requestsPerMonth: 40000,
          avgInputTokens: 1500,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.5,
          batchEligibleShare: 0,
          inferredFields: ["avgInputTokens", "avgOutputTokens", "repeatedPrefixShare"],
        },
        {
          label: "Nightly Ticket Tagger",
          modelId: "openai-gpt-6.3-astra",
          requestsPerMonth: 200000,
          avgInputTokens: 400,
          avgOutputTokens: 60,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixShare: 0.2,
          batchEligibleShare: 1.0,
          inferredFields: ["avgInputTokens", "avgOutputTokens"],
        },
      ],
    };

    const res = validateIntakePayload(raw);
    expect(res.ok).toBe(true);
    expect(res.lines).toHaveLength(2);
    expect(res.lines[0].inferredFields).toContain("avgInputTokens");
  });

  it("rejects payloads with unsupported modelId or negative token counts", () => {
    const badModel = validateIntakePayload({
      lines: [
        {
          label: "Bot",
          modelId: "made-up-model-9000",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "good_enough",
        },
      ],
    });
    expect(badModel.ok).toBe(false);
    expect(badModel.error).toMatch(/unsupported modelId/);

    const negativeReq = validateIntakePayload({
      lines: [
        {
          label: "Bot",
          modelId: "openai-gpt-6.3-astra",
          requestsPerMonth: -50,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "good_enough",
        },
      ],
    });
    expect(negativeReq.ok).toBe(false);
  });

  it("clamps repeatedPrefixShare and batchEligibleShare to [0, 1]", () => {
    const res = validateIntakePayload({
      lines: [
        {
          label: "Batch Job",
          modelId: "anthropic-claude-opus-5.5",
          requestsPerMonth: 10000,
          avgInputTokens: 800,
          avgOutputTokens: 200,
          taskType: "summarisation",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 1.4,
          batchEligibleShare: -0.2,
        },
      ],
    });
    expect(res.ok).toBe(true);
    expect(res.lines[0].repeatedPrefixShare).toBe(1);
    expect(res.lines[0].batchEligibleShare).toBe(0);
  });

  it("returns a clear error when LLM output is not valid JSON", () => {
    const res = parseAndValidateIntakeText("Here is your JSON: {broken");
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/not valid JSON/);
  });
});
