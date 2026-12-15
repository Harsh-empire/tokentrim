# Model Quality Tiers

Every model in `src/lib/models.ts` is assigned to a quality tier (`frontier`, `mid`, `small`) and mapped to supported task types. The cost engine only recommends a downgrade if the candidate model's tier meets the user's `qualityRequirement` for that `taskType`.

## Quality Requirement Mapping

| User Quality Requirement | Allowed Model Tiers | Rationale |
| :--- | :--- | :--- |
| `must_stay_frontier` | `frontier` only | Sensitive reasoning, complex code, or high-stakes agentic workflows where latency/cost cannot trade off frontier capability. |
| `good_enough` | `frontier`, `mid` | Production chatbots, RAG/Q&A, and summarisation where mid-tier models deliver strong quality at 3–10x lower cost. |
| `cheapest_that_works` | `frontier`, `mid`, `small` | Classification, extraction, tagging, and simple routing where small models match accuracy at a fraction of the price. |

## Task-Type Suitability & Sources

- **Chat / RAG Q&A / Summarisation:** Mid-tier models (`GPT-6.2 Sol`, `Claude Sonnet 5.5`, `Gemini 3.8 Flash`, `Mistral Large 3`, `DeepSeek-V4.1-Flash`, `Llama 3.3 70B`) perform strongly on general instruction-following and grounded retrieval benchmarks (Chatbot Arena / LMSYS & provider model cards: https://lmarena.ai/, https://openai.com/api/, https://www.anthropic.com/claude, https://ai.google.dev/gemini-api/docs/models).
- **Classification / Extraction:** Small models (`GPT-6 Luna`, `Claude Haiku 5.5`, `Gemini 3.1 Flash-Lite`, `Mistral Small 4`, `Llama 3.1 8B Instant`) reliably follow JSON/schema classification prompts (structured outputs documentation: https://platform.openai.com/docs/guides/structured-outputs, https://docs.mistral.ai/).
- **Code Generation & Agentic / Multi-step:** Flagship (`frontier`) models remain recommended when `must_stay_frontier` is selected, while `good_enough` allows strong `mid` models (`Claude Sonnet 5.5`, `GPT-6.2 Sol`, `DeepSeek-V4.1-Flash`). Small (`8B`/lite) models are excluded from `agentic` and `code_generation` recommendations even under `cheapest_that_works` because multi-step tool calling degrades sharply on 8B-class models.

## Judgment Calls

1. **Excluding `small` models from `agentic` and `code_generation`:** Even if a user selects `cheapest_that_works`, recommending an 8B model for multi-step agentic tool calling creates silent reliability failures. The cost engine caps downgrades for `agentic` and `code_generation` at `mid` tier.
2. **Routing split assumption (35% easy / 65% frontier):** When `must_stay_frontier` is selected on `chat`, `rag_qa`, or `summarisation`, we assume 35% of incoming prompts are simple greetings, FAQ lookups, or short confirmations that a router can safely send to a `small` model while keeping 65% on the user's `frontier` model.
3. **DeepSeek off-peak vs. peak:** We store DeepSeek's peak rates as the conservative baseline list price and model off-peak scheduling as its 50% batch/off-peak lever.
