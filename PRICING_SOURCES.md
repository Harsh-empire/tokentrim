# Pricing Sources

All per-1M-token prices used in TokenTrim's deterministic cost engine (`src/lib/models.ts`) are listed below, verified on **2026-12-15**.

## OpenAI
- **GPT-6.3 Astra** (Flagship): input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-15
  - Prompt caching: read $0.40 per 1M tokens (95% discount) — Batch API: 50% off input & output
- **GPT-6.2 Sol** (Mid-tier): input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-15
  - Prompt caching: read $0.10 per 1M tokens (95% discount) — Batch API: 50% off input & output
- **GPT-6 Luna** (Small): input $0.10 / output $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-15
  - Prompt caching: read $0.01 per 1M tokens — Batch API: 50% off input & output

## Anthropic
- **Claude Opus 5.5** (Flagship): input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-15
  - Prompt caching: read $0.20 per 1M tokens (0.05x) — Batch API: 50% off (stacks with caching)
- **Claude Sonnet 5.5** (Mid-tier): input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-15
  - Prompt caching: read $0.10 per 1M tokens (0.05x) — Batch API: 50% off
- **Claude Haiku 5.5** (Small): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-15
  - Prompt caching: read $0.01 per 1M tokens (0.10x) — Batch API: 50% off

## Google (Gemini)
- **Gemini Pro** (Flagship): input $2.00 / output $10.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
  - Context caching: read $0.20 per 1M tokens (0.10x) — Batch API: 50% off
- **Gemini 3.8 Flash** (Mid-tier): input $1.50 / output $7.50 per 1M tokens (standard list price; promotional rate $0.75 / $3.75 runs through 2026-12-31) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
  - Context caching: write $1.50 / read $0.15 per 1M tokens — Batch API: 50% off
- **Gemini 3.1 Flash-Lite** (Small): input $0.25 / output $1.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
  - Context caching: read $0.025 per 1M tokens — Batch API: 50% off

## Mistral AI
- **Mistral Large 4** (Flagship): input $1.36 / output $4.18 per 1M tokens — https://mistral.ai/technology/#pricing — checked 2026-12-15
  - Context caching: read $0.136 per 1M tokens (~10%) — Batch API: 50% off
- **Mistral Large 3** (Mid-tier): input $0.50 / output $1.50 per 1M tokens — https://docs.mistral.ai/ — checked 2026-12-15
  - Context caching: read $0.05 per 1M tokens — Batch API: 50% off
- **Mistral Small 4** (Small): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/ — checked 2026-12-15
  - Context caching: read $0.015 per 1M tokens — Batch API: 50% off

## DeepSeek
- **DeepSeek-V4-Pro** (Flagship): input $1.32 (peak) / output $3.96 (peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15
  - Context caching: write $1.32 / hit $0.044 per 1M tokens — Off-peak: 50% off during off-peak hours (no separate 24h Batch API modeled)
- **DeepSeek-V4.1-Flash** (Mid-tier): input $0.30 (peak) / output $1.20 (peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15
  - Context caching: write $0.30 / hit $0.006 per 1M tokens — Off-peak: 50% off (no separate 24h Batch API modeled)
- **DeepSeek-V4-Lite** (Small, off-peak equivalent baseline): input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15
  - Context caching: hit $0.003 per 1M tokens

## Hosted Open-Weight (Groq)
- **Llama 3.3 70B SpecDec** (Mid-tier hosted open-weight): input $0.59 / output $0.99 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-15
  - Prompt caching: not offered — Batch API: 50% off
- **Llama 3.3 70B Versatile** (Mid-tier hosted open-weight): input $0.59 / output $0.79 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-15
  - Prompt caching: not offered — Batch API: 50% off
- **Llama 3.1 8B Instant** (Small hosted open-weight): input $0.05 / output $0.08 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-15
  - Prompt caching: not offered — Batch API: 50% off
