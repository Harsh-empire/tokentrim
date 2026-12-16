import {
  LlmModel,
  MODELS,
  QualityRequirement,
  QualityTier,
  TaskType,
  findModelById,
} from "./models";

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Fraction 0..1 of input tokens that are a repeated system/context prefix */
  repeatedPrefixShare: number;
  /** Fraction 0..1 of requests that can wait up to 24 hours (batch eligible) */
  batchEligibleShare: number;
}

export interface LeverBreakdown {
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  meterlineDiscountSavings: number;
}

export interface ModelOptionComparison {
  model: LlmModel;
  monthlyCost: number;
  monthlySavingsVsCurrent: number;
  tradeOff: string;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModel: LlmModel;
  recommendedModel: LlmModel;
  currentMonthlyCost: number;
  /** Optimised monthly spend at list prices (before Meterline's 20% discount) */
  optimisedMonthlyCost: number;
  /** Optimised monthly spend after Meterline's flat 20% committed-capacity discount */
  withMeterlineMonthlyCost: number;
  /** Monthly savings at list prices (downgrade + caching + batch + routing) */
  monthlySavings: number;
  annualSavings: number;
  /** Total monthly savings including Meterline's 20% committed-capacity discount */
  monthlySavingsWithMeterline: number;
  annualSavingsWithMeterline: number;
  levers: LeverBreakdown;
  reason: string;
  topThreeOptions: ModelOptionComparison[];
}

export interface WorkloadReport {
  lines: LineOptimizationResult[];
  totalCurrentMonthlyCost: number;
  totalOptimisedMonthlyCost: number;
  totalWithMeterlineMonthlyCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalMonthlySavingsWithMeterline: number;
  totalAnnualSavingsWithMeterline: number;
  totalLevers: LeverBreakdown;
  /** True when list-price monthly savings > $1,000 */
  isHighSavings: boolean;
  /** True when list-price monthly savings < $50 */
  isLowSavings: boolean;
}

/** Flat 20% discount assumed for Meterline committed-use capacity */
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

/** Assumed share of easy requests routed to a small model when staying frontier */
export const ROUTING_EASY_SHARE = 0.35;

/**
 * Assumed cache write fraction of cached prefix tokens (5% refresh/write, 95% cache hit).
 * Accounts for providers that bill 1.25x on cache writes (OpenAI/Anthropic).
 */
export const CACHE_WRITE_REFRESH_SHARE = 0.05;

export function allowedTiersFor(
  taskType: TaskType,
  quality: QualityRequirement
): QualityTier[] {
  if (quality === "must_stay_frontier") {
    return ["frontier"];
  }
  if (quality === "good_enough") {
    return ["frontier", "mid"];
  }
  if (taskType === "agentic" || taskType === "code_generation") {
    return ["frontier", "mid"];
  }
  return ["frontier", "mid", "small"];
}

export function computeRawMonthlyCost(
  model: LlmModel,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const safeRequests = Math.max(0, requestsPerMonth);
  const safeInput = Math.max(0, avgInputTokens);
  const safeOutput = Math.max(0, avgOutputTokens);

  const inputMillions = (safeRequests * safeInput) / 1_000_000;
  const outputMillions = (safeRequests * safeOutput) / 1_000_000;

  return inputMillions * model.inputPer1M + outputMillions * model.outputPer1M;
}

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.min(1, Math.max(0, val));
}

/**
 * Applies optimization levers sequentially so savings are NEVER double-counted:
 * 1. Model downgrade (cheapest model in allowed quality tiers)
 * 2. Prompt caching (on the selected model's input prefix, accounting for cache write + read)
 * 3. Batch pricing (on the remaining post-cache cost for batch-eligible requests)
 * 4. Routing (only if `must_stay_frontier` on chat/rag_qa/summarisation: route 35% easy prompts to cheapest small model)
 * 5. Meterline committed capacity (flat 20% off the optimised list-price spend)
 */
export function optimizeWorkloadLine(
  line: WorkloadLine
): LineOptimizationResult {
  const currentModel = findModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown modelId: ${line.modelId}`);
  }

  const prefixShare = clamp01(line.repeatedPrefixShare);
  const batchShare = clamp01(line.batchEligibleShare);

  const currentMonthlyCost = computeRawMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // 1. Model downgrade candidates
  const allowedTiers = allowedTiersFor(line.taskType, line.qualityRequirement);
  const eligibleModels = MODELS.filter((m) => allowedTiers.includes(m.tier));

  const ranked = eligibleModels
    .map((model) => ({
      model,
      rawCost: computeRawMonthlyCost(
        model,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ),
    }))
    .sort((a, b) => a.rawCost - b.rawCost);

  const cheapestEligible = ranked[0]?.model ?? currentModel;
  const cheapestRawCost = ranked[0]?.rawCost ?? currentMonthlyCost;
  const recommendedModel =
    cheapestRawCost < currentMonthlyCost ? cheapestEligible : currentModel;

  const afterDowngradeCost = Math.min(currentMonthlyCost, cheapestRawCost);
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  // 2. Prompt caching on the RECOMMENDED model (never on the replaced model)
  const inputMillions =
    (Math.max(0, line.requestsPerMonth) * Math.max(0, line.avgInputTokens)) /
    1_000_000;
  const outputMillions =
    (Math.max(0, line.requestsPerMonth) * Math.max(0, line.avgOutputTokens)) /
    1_000_000;

  let cachingSavings = 0;
  if (prefixShare > 0 && recommendedModel.cachedInputPer1M !== null) {
    const writeRate =
      recommendedModel.cacheWritePer1M ?? recommendedModel.inputPer1M;
    const effectiveCachedRate =
      CACHE_WRITE_REFRESH_SHARE * writeRate +
      (1 - CACHE_WRITE_REFRESH_SHARE) * recommendedModel.cachedInputPer1M;
    const perTokenSaving = recommendedModel.inputPer1M - effectiveCachedRate;
    if (perTokenSaving > 0) {
      cachingSavings = inputMillions * prefixShare * perTokenSaving;
    }
  }
  const afterCachingCost = Math.max(0, afterDowngradeCost - cachingSavings);

  // 3. Batch pricing on the remaining post-cache cost
  const batchSavings =
    batchShare > 0 && recommendedModel.batchDiscount > 0
      ? afterCachingCost * batchShare * recommendedModel.batchDiscount
      : 0;
  const afterBatchCost = Math.max(0, afterCachingCost - batchSavings);

  // 4. Routing: only when staying on frontier for chat, rag_qa, or summarisation
  let routingSavings = 0;
  const routingEligibleTask =
    line.taskType === "chat" ||
    line.taskType === "rag_qa" ||
    line.taskType === "summarisation";

  if (
    line.qualityRequirement === "must_stay_frontier" &&
    routingEligibleTask &&
    afterBatchCost > 0
  ) {
    const smallModels = MODELS.filter((m) => m.tier === "small").sort(
      (a, b) =>
        computeRawMonthlyCost(
          a,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        ) -
        computeRawMonthlyCost(
          b,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        )
    );
    const routerTarget = smallModels[0];
    if (routerTarget) {
      const targetFullCost =
        inputMillions * routerTarget.inputPer1M +
        outputMillions * routerTarget.outputPer1M;
      const targetAfterBatch =
        targetFullCost * (1 - batchShare * routerTarget.batchDiscount);
      routingSavings =
        Math.max(0, afterBatchCost - targetAfterBatch) * ROUTING_EASY_SHARE;
    }
  }

  const optimisedMonthlyCost = Math.max(0, afterBatchCost - routingSavings);

  // 5. Meterline flat 20% committed-capacity discount on top
  const meterlineDiscountSavings =
    optimisedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const withMeterlineMonthlyCost = Math.max(
    0,
    optimisedMonthlyCost - meterlineDiscountSavings
  );

  const monthlySavings = Math.max(0, currentMonthlyCost - optimisedMonthlyCost);
  const annualSavings = monthlySavings * 12;
  const monthlySavingsWithMeterline = Math.max(
    0,
    currentMonthlyCost - withMeterlineMonthlyCost
  );
  const annualSavingsWithMeterline = monthlySavingsWithMeterline * 12;

  const topThreeOptions: ModelOptionComparison[] = ranked
    .slice(0, 3)
    .map((entry) => ({
      model: entry.model,
      monthlyCost: entry.rawCost,
      monthlySavingsVsCurrent: currentMonthlyCost - entry.rawCost,
      tradeOff: entry.model.tradeOff,
    }));

  const reasonParts: string[] = [];
  if (recommendedModel.id !== currentModel.id) {
    reasonParts.push(
      `Switch ${currentModel.name} -> ${recommendedModel.name} (${recommendedModel.tier} tier meets ${line.qualityRequirement.replaceAll("_", " ")})`
    );
  } else {
    reasonParts.push(`Keep ${currentModel.name} for quality`);
  }
  if (cachingSavings > 0) reasonParts.push("enable prompt caching");
  if (batchSavings > 0) reasonParts.push("use 24h batch API");
  if (routingSavings > 0)
    reasonParts.push("route 35% easy prompts to small model");

  return {
    lineId: line.id,
    label: line.label || "Workload",
    currentModel,
    recommendedModel,
    currentMonthlyCost,
    optimisedMonthlyCost,
    withMeterlineMonthlyCost,
    monthlySavings,
    annualSavings,
    monthlySavingsWithMeterline,
    annualSavingsWithMeterline,
    levers: {
      downgradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
      meterlineDiscountSavings,
    },
    reason: `${reasonParts.join(", ")}.`,
    topThreeOptions,
  };
}

export function calculateWorkloadReport(lines: WorkloadLine[]): WorkloadReport {
  const results = lines.map(optimizeWorkloadLine);

  const totalCurrentMonthlyCost = results.reduce(
    (sum, r) => sum + r.currentMonthlyCost,
    0
  );
  const totalOptimisedMonthlyCost = results.reduce(
    (sum, r) => sum + r.optimisedMonthlyCost,
    0
  );
  const totalWithMeterlineMonthlyCost = results.reduce(
    (sum, r) => sum + r.withMeterlineMonthlyCost,
    0
  );
  const totalMonthlySavings = Math.max(
    0,
    totalCurrentMonthlyCost - totalOptimisedMonthlyCost
  );
  const totalAnnualSavings = totalMonthlySavings * 12;
  const totalMonthlySavingsWithMeterline = Math.max(
    0,
    totalCurrentMonthlyCost - totalWithMeterlineMonthlyCost
  );
  const totalAnnualSavingsWithMeterline = totalMonthlySavingsWithMeterline * 12;

  const totalLevers = results.reduce<LeverBreakdown>(
    (acc, r) => ({
      downgradeSavings: acc.downgradeSavings + r.levers.downgradeSavings,
      cachingSavings: acc.cachingSavings + r.levers.cachingSavings,
      batchSavings: acc.batchSavings + r.levers.batchSavings,
      routingSavings: acc.routingSavings + r.levers.routingSavings,
      meterlineDiscountSavings:
        acc.meterlineDiscountSavings + r.levers.meterlineDiscountSavings,
    }),
    {
      downgradeSavings: 0,
      cachingSavings: 0,
      batchSavings: 0,
      routingSavings: 0,
      meterlineDiscountSavings: 0,
    }
  );

  return {
    lines: results,
    totalCurrentMonthlyCost,
    totalOptimisedMonthlyCost,
    totalWithMeterlineMonthlyCost,
    totalMonthlySavings,
    totalAnnualSavings,
    totalMonthlySavingsWithMeterline,
    totalAnnualSavingsWithMeterline,
    totalLevers,
    isHighSavings: totalMonthlySavings > 1000,
    isLowSavings: totalMonthlySavings < 50,
  };
}
