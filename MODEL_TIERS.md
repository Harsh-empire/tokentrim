# Model Quality Tiers

Every model in `src/lib/models.ts` (18 models across 6 providers) is assigned a canonical quality tier (`frontier`, `mid`, `small`). The deterministic cost engine (`src/lib/cost-engine.ts`) only recommends a model downgrade if the candidate meets the user's `qualityRequirement` for that `taskType`—and caps `agentic` and `code_generation` at `mid` tier (never recommending `small` models).

---

## Catalog Tier Summary (Matches `src/lib/models.ts`)

| Provider | Frontier | Mid | Small | Verified Model Docs Source |
| :--- | :--- | :--- | :--- | :--- |
| **OpenAI** | `GPT-6.3 Astra` | `GPT-6.2 Sol` | `GPT-6 Luna` | https://platform.openai.com/docs/models |
| **Anthropic** | `Claude Opus 5.5` | `Claude Sonnet 5.5` | `Claude Haiku 5.5` | https://docs.anthropic.com/en/docs/about-claude/models |
| **Google (Gemini)** | `Gemini Pro` | `Gemini 3.8 Flash` | `Gemini 3.1 Flash-Lite` | https://ai.google.dev/gemini-api/docs/models |
| **Mistral AI** | `Mistral Large 4` | `Mistral Large 3` | `Mistral Small 4` | https://docs.mistral.ai/getting-started/models/models_overview/ |
| **DeepSeek** | `DeepSeek-V4-Pro` | `DeepSeek-V4.1-Flash` | `DeepSeek-V4-Lite` | https://api-docs.deepseek.com/quick_start/pricing |
| **Groq (Llama)** | *(none in catalog)* | `Llama 3.3 70B SpecDec`, `Llama 3.3 70B Versatile` | `Llama 3.1 8B Instant` | https://console.groq.com/docs/models |

*(Benchmark note: https://www.swebench.com/ returned HTTP 200 for `code_generation`/`agentic`, and https://arena.ai/leaderboard (formerly `lmarena.ai`) was verified live in browser for overall/chat rankings; all 6 provider docs URLs above returned HTTP 200.)*

---

## Per-Task-Type Placements & Sources

### 1. Chat (`chat`) — Leaderboard: https://arena.ai/leaderboard
- **Frontier (`must_stay_frontier`):** `GPT-6.3 Astra` (https://platform.openai.com/docs/models), `Claude Opus 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini Pro` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 4` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4-Pro` (https://api-docs.deepseek.com/quick_start/pricing).
- **Mid (`good_enough`):** `GPT-6.2 Sol` (https://platform.openai.com/docs/models), `Claude Sonnet 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini 3.8 Flash` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 3` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4.1-Flash` (https://api-docs.deepseek.com/quick_start/pricing), `Llama 3.3 70B SpecDec` & `Llama 3.3 70B Versatile` (https://console.groq.com/docs/models).
- **Small (`cheapest_that_works` / 35% easy-prompt routing):** `GPT-6 Luna` (https://platform.openai.com/docs/models), `Claude Haiku 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini 3.1 Flash-Lite` (https://ai.google.dev/gemini-api/docs/models), `Mistral Small 4` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4-Lite` (https://api-docs.deepseek.com/quick_start/pricing), `Llama 3.1 8B Instant` (https://console.groq.com/docs/models).
- **Where I used judgment:** Placed `Llama 3.3 70B SpecDec` and `Llama 3.3 70B Versatile` in `mid` rather than `frontier` so `must_stay_frontier` never silently downgrades flagship chat workloads to 70B open-weight models; assumed 35% of `must_stay_frontier` chat prompts are simple greetings/FAQs safe for `small` routing.

### 2. Classification & Extraction (`classification_extraction`)
- **Frontier (`must_stay_frontier`):** `GPT-6.3 Astra` (https://platform.openai.com/docs/models), `Claude Opus 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini Pro` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 4` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4-Pro` (https://api-docs.deepseek.com/quick_start/pricing).
- **Mid (`good_enough`):** `GPT-6.2 Sol` (https://platform.openai.com/docs/models), `Claude Sonnet 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini 3.8 Flash` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 3` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4.1-Flash` (https://api-docs.deepseek.com/quick_start/pricing), `Llama 3.3 70B SpecDec` & `Llama 3.3 70B Versatile` (https://console.groq.com/docs/models).
- **Small (`cheapest_that_works`):** `GPT-6 Luna` (https://platform.openai.com/docs/models), `Claude Haiku 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini 3.1 Flash-Lite` (https://ai.google.dev/gemini-api/docs/models), `Mistral Small 4` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4-Lite` (https://api-docs.deepseek.com/quick_start/pricing), `Llama 3.1 8B Instant` (https://console.groq.com/docs/models).
- **Where I used judgment:** Allowed all `small` models under `cheapest_that_works` because structured tagging/JSON extraction with fixed labels is well within 8B/mini model capabilities.

### 3. Summarisation (`summarisation`)
- **Frontier (`must_stay_frontier`):** `GPT-6.3 Astra` (https://platform.openai.com/docs/models), `Claude Opus 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini Pro` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 4` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4-Pro` (https://api-docs.deepseek.com/quick_start/pricing).
- **Mid (`good_enough`):** `GPT-6.2 Sol` (https://platform.openai.com/docs/models), `Claude Sonnet 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini 3.8 Flash` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 3` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4.1-Flash` (https://api-docs.deepseek.com/quick_start/pricing), `Llama 3.3 70B SpecDec` & `Llama 3.3 70B Versatile` (https://console.groq.com/docs/models).
- **Small (`cheapest_that_works`):** `GPT-6 Luna` (https://platform.openai.com/docs/models), `Claude Haiku 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini 3.1 Flash-Lite` (https://ai.google.dev/gemini-api/docs/models), `Mistral Small 4` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4-Lite` (https://api-docs.deepseek.com/quick_start/pricing), `Llama 3.1 8B Instant` (https://console.groq.com/docs/models).
- **Where I used judgment:** Kept `summarisation` eligible for `small` models under `cheapest_that_works` and `35%` easy-prompt routing under `must_stay_frontier`, assuming short/medium documents where extractive summary fidelity is sufficient.

### 4. RAG / Q&A (`rag_qa`)
- **Frontier (`must_stay_frontier`):** `GPT-6.3 Astra` (https://platform.openai.com/docs/models), `Claude Opus 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini Pro` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 4` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4-Pro` (https://api-docs.deepseek.com/quick_start/pricing).
- **Mid (`good_enough`):** `GPT-6.2 Sol` (https://platform.openai.com/docs/models), `Claude Sonnet 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini 3.8 Flash` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 3` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4.1-Flash` (https://api-docs.deepseek.com/quick_start/pricing), `Llama 3.3 70B SpecDec` & `Llama 3.3 70B Versatile` (https://console.groq.com/docs/models).
- **Small (`cheapest_that_works`):** `GPT-6 Luna` (https://platform.openai.com/docs/models), `Claude Haiku 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini 3.1 Flash-Lite` (https://ai.google.dev/gemini-api/docs/models), `Mistral Small 4` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4-Lite` (https://api-docs.deepseek.com/quick_start/pricing), `Llama 3.1 8B Instant` (https://console.groq.com/docs/models).
- **Where I used judgment:** Grounded Q&A relies on context faithfulness rather than open-ended reasoning, so `mid` models (`good_enough`) handle most production RAG while `small` handles simple retrieved lookups under `cheapest_that_works`.

### 5. Code Generation (`code_generation`) — Benchmark: https://www.swebench.com/
- **Frontier (`must_stay_frontier`):** `GPT-6.3 Astra` (https://platform.openai.com/docs/models), `Claude Opus 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini Pro` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 4` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4-Pro` (https://api-docs.deepseek.com/quick_start/pricing).
- **Mid (`good_enough` and `cheapest_that_works` floor):** `GPT-6.2 Sol` (https://platform.openai.com/docs/models), `Claude Sonnet 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini 3.8 Flash` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 3` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4.1-Flash` (https://api-docs.deepseek.com/quick_start/pricing), `Llama 3.3 70B SpecDec` & `Llama 3.3 70B Versatile` (https://console.groq.com/docs/models).
- **Small:** *Excluded for `code_generation`.*
- **Where I used judgment:** Excluded `small` (8B/lite) models even when `cheapest_that_works` is selected because multi-file syntax accuracy and API adherence degrade sharply below `mid` tier (consistent with SWE-bench performance gaps: https://www.swebench.com/).

### 6. Agentic / Multi-Step (`agentic`) — Benchmark: https://www.swebench.com/
- **Frontier (`must_stay_frontier`):** `GPT-6.3 Astra` (https://platform.openai.com/docs/models), `Claude Opus 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini Pro` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 4` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4-Pro` (https://api-docs.deepseek.com/quick_start/pricing).
- **Mid (`good_enough` and `cheapest_that_works` floor):** `GPT-6.2 Sol` (https://platform.openai.com/docs/models), `Claude Sonnet 5.5` (https://docs.anthropic.com/en/docs/about-claude/models), `Gemini 3.8 Flash` (https://ai.google.dev/gemini-api/docs/models), `Mistral Large 3` (https://docs.mistral.ai/getting-started/models/models_overview/), `DeepSeek-V4.1-Flash` (https://api-docs.deepseek.com/quick_start/pricing), `Llama 3.3 70B SpecDec` & `Llama 3.3 70B Versatile` (https://console.groq.com/docs/models).
- **Small:** *Excluded for `agentic`.*
- **Where I used judgment:** Multi-step tool calling compounds small error rates across steps, so `cost-engine.ts` enforces a `mid` tier floor for `agentic` workloads and disables small-model routing under `must_stay_frontier`.
