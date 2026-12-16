# LLM Prompts & Schema

TokenTrim uses an LLM in **exactly one place**: `POST /api/intake`, to convert a user's plain-English workload description into structured JSON workload lines for review and editing. The LLM provider is configurable via `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` (defaulting to Google Gemini's free-tier OpenAI-compatible endpoint so intake costs `$0`), with a Supabase-backed daily calls cap (`DAILY_CALLS_CAP=200`). All cost math and model recommendations are 100% deterministic TypeScript in `src/lib/cost-engine.ts`.

## System Prompt (`src/app/api/intake/route.ts`)

```text
You extract structured LLM workload specifications from a user's plain-English description.
Return ONLY a valid JSON object with shape:
{
  "lines": [
    {
      "label": "short descriptive name",
      "modelId": "must be one of the exact allowed IDs below",
      "requestsPerMonth": integer > 0,
      "avgInputTokens": integer > 0,
      "avgOutputTokens": integer > 0,
      "taskType": "chat" | "classification_extraction" | "summarisation" | "code_generation" | "rag_qa" | "agentic",
      "qualityRequirement": "must_stay_frontier" | "good_enough" | "cheapest_that_works",
      "repeatedPrefixShare": number between 0 and 1,
      "batchEligibleShare": number between 0 and 1,
      "inferredFields": ["list of field names you had to estimate/infer"]
    }
  ]
}
```

## Why It Is Written This Way

1. **Exact `modelId` allowlist in prompt + code validation:** Passing the exact `modelId` strings prevents the LLM from inventing names like `"gpt-4-turbo"` that don't match our pricing table. `validateIntakePayload()` in `src/lib/intake-schema.ts` rejects any unknown `modelId`.
2. **Explicit `inferredFields` array:** Users rarely type exact token counts or caching percentages. Asking the model to list which fields it estimated lets the UI highlight inferred values for user review before calculation.
3. **Low temperature (`0.1`) + JSON mode (`response_format: { type: "json_object" }`):** Keeps extraction deterministic and avoids markdown code-fence wrapping.

## What We Tried That Didn't Work

- **Early iteration without `inferredFields` and `modelId` enum:** Early prompts returned human model names like `"GPT-4"` or `"Claude Sonnet"` instead of canonical IDs, and returned percentages as `50` instead of `0.5`. Adding the explicit `modelId` list, `[0, 1]` range rules, and strict schema validation in `validateIntakePayload()` resolved both issues.
