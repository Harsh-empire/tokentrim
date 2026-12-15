export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type QualityTier = "frontier" | "mid" | "small";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export interface LlmModel {
  id: string;
  provider: ProviderId;
  providerName: string;
  name: string;
  tier: QualityTier;
  /** Standard list price in USD per 1M input tokens */
  inputPer1M: number;
  /** Standard list price in USD per 1M output tokens */
  outputPer1M: number;
  /** Cached input read price in USD per 1M tokens, or null if unsupported */
  cachedInputPer1M: number | null;
  /** Batch API discount fraction (e.g. 0.5 = 50% off), or 0 if unsupported */
  batchDiscount: number;
  /** Short trade-off note shown on comparison cards */
  tradeOff: string;
}

export const PROVIDERS: { id: ProviderId; name: string }[] = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google (Gemini)" },
  { id: "mistral", name: "Mistral AI" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "groq", name: "Groq (Llama)" },
];

export const MODELS: LlmModel[] = [
  // OpenAI
  {
    id: "openai-gpt-6.3-astra",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6.3 Astra",
    tier: "frontier",
    inputPer1M: 8.0,
    outputPer1M: 40.0,
    cachedInputPer1M: 0.4,
    batchDiscount: 0.5,
    tradeOff: "Highest reasoning capability; highest per-token cost.",
  },
  {
    id: "openai-gpt-6.2-sol",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6.2 Sol",
    tier: "mid",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.1,
    batchDiscount: 0.5,
    tradeOff: "4x cheaper than Astra with strong chat, RAG, and coding quality.",
  },
  {
    id: "openai-gpt-6-luna",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6 Luna",
    tier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.4,
    cachedInputPer1M: 0.01,
    batchDiscount: 0.5,
    tradeOff: "Ultra-low cost for classification, extraction, and simple routing.",
  },

  // Anthropic
  {
    id: "anthropic-claude-opus-5.5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Opus 5.5",
    tier: "frontier",
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cachedInputPer1M: 0.2,
    batchDiscount: 0.5,
    tradeOff: "Frontier coding and agentic reliability; moderate frontier price.",
  },
  {
    id: "anthropic-claude-sonnet-5.5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Sonnet 5.5",
    tier: "mid",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.1,
    batchDiscount: 0.5,
    tradeOff: "Strong balance of code, RAG, and instruction following.",
  },
  {
    id: "anthropic-claude-haiku-5.5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Haiku 5.5",
    tier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cachedInputPer1M: 0.01,
    batchDiscount: 0.5,
    tradeOff: "Fast, low-cost model for tagging, extraction, and short replies.",
  },

  // Google (Gemini)
  {
    id: "google-gemini-pro",
    provider: "google",
    providerName: "Google (Gemini)",
    name: "Gemini Pro",
    tier: "frontier",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.2,
    batchDiscount: 0.5,
    tradeOff: "Long-context frontier reasoning at mid-tier list price.",
  },
  {
    id: "google-gemini-3.8-flash",
    provider: "google",
    providerName: "Google (Gemini)",
    name: "Gemini 3.8 Flash",
    tier: "mid",
    inputPer1M: 0.75,
    outputPer1M: 3.75,
    cachedInputPer1M: 0.075,
    batchDiscount: 0.5,
    tradeOff: "High-speed mid-tier model with 50% batch discount.",
  },
  {
    id: "google-gemini-3.1-flash-lite",
    provider: "google",
    providerName: "Google (Gemini)",
    name: "Gemini 3.1 Flash-Lite",
    tier: "small",
    inputPer1M: 0.25,
    outputPer1M: 1.5,
    cachedInputPer1M: 0.025,
    batchDiscount: 0.5,
    tradeOff: "Lightweight multimodal model for high-volume extraction.",
  },

  // Mistral AI
  {
    id: "mistral-large-4",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Mistral Large 4",
    tier: "frontier",
    inputPer1M: 1.36,
    outputPer1M: 4.18,
    cachedInputPer1M: 0.136,
    batchDiscount: 0.5,
    tradeOff: "Cost-effective European frontier model with multilingual strength.",
  },
  {
    id: "mistral-large-3",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Mistral Large 3",
    tier: "mid",
    inputPer1M: 0.5,
    outputPer1M: 1.5,
    cachedInputPer1M: 0.05,
    batchDiscount: 0.5,
    tradeOff: "Strong mid-tier price/performance for European & general tasks.",
  },
  {
    id: "mistral-small-4",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Mistral Small 4",
    tier: "small",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cachedInputPer1M: 0.015,
    batchDiscount: 0.5,
    tradeOff: "Compact model suited for classification and structured JSON.",
  },

  // DeepSeek
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek-V4-Pro",
    tier: "frontier",
    inputPer1M: 1.32,
    outputPer1M: 3.96,
    cachedInputPer1M: 0.044,
    batchDiscount: 0.5,
    tradeOff: "Strong reasoning and coding; 50% off during off-peak hours.",
  },
  {
    id: "deepseek-v4.1-flash",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek-V4.1-Flash",
    tier: "mid",
    inputPer1M: 0.3,
    outputPer1M: 1.2,
    cachedInputPer1M: 0.006,
    batchDiscount: 0.5,
    tradeOff: "Very low-cost mid-tier with automatic prefix caching.",
  },
  {
    id: "deepseek-v4-lite",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek-V4-Lite",
    tier: "small",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cachedInputPer1M: 0.003,
    batchDiscount: 0.5,
    tradeOff: "Ultra-cheap cache hits for repetitive extraction jobs.",
  },

  // Groq (Hosted Open-Weight Llama)
  {
    id: "groq-llama-3.3-70b-specdec",
    provider: "groq",
    providerName: "Groq (Llama)",
    name: "Llama 3.3 70B SpecDec",
    tier: "frontier",
    inputPer1M: 0.59,
    outputPer1M: 0.99,
    cachedInputPer1M: null,
    batchDiscount: 0.5,
    tradeOff: "Open-weight 70B with ultra-fast inference; no prompt caching.",
  },
  {
    id: "groq-llama-3.3-70b-versatile",
    provider: "groq",
    providerName: "Groq (Llama)",
    name: "Llama 3.3 70B Versatile",
    tier: "mid",
    inputPer1M: 0.59,
    outputPer1M: 0.79,
    cachedInputPer1M: null,
    batchDiscount: 0.5,
    tradeOff: "Open-weight mid-tier workhorse; no prompt caching.",
  },
  {
    id: "groq-llama-3.1-8b-instant",
    provider: "groq",
    providerName: "Groq (Llama)",
    name: "Llama 3.1 8B Instant",
    tier: "small",
    inputPer1M: 0.05,
    outputPer1M: 0.08,
    cachedInputPer1M: null,
    batchDiscount: 0.5,
    tradeOff: "Lowest raw token price for simple tagging and routing.",
  },
];

export function findModelById(id: string): LlmModel | undefined {
  return MODELS.find((m) => m.id === id);
}
