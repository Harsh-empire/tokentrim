import { MODELS, QualityRequirement, TaskType } from "./models";

export interface ExtractedWorkloadLine {
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixShare: number;
  batchEligibleShare: number;
  /** Field names whose values were inferred rather than explicitly stated */
  inferredFields: string[];
}

export interface IntakeValidationResult {
  ok: boolean;
  lines: ExtractedWorkloadLine[];
  error?: string;
}

const VALID_TASKS: Set<TaskType> = new Set([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
]);

const VALID_QUALITIES: Set<QualityRequirement> = new Set([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

const VALID_MODEL_IDS = new Set(MODELS.map((m) => m.id));

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

/**
 * Validates raw JSON returned by the LLM against our strict workload schema.
 * Rejects malformed payloads, invalid modelIds, or negative/NaN numbers.
 */
export function validateIntakePayload(raw: unknown): IntakeValidationResult {
  if (!raw || typeof raw !== "object") {
    return { ok: false, lines: [], error: "Intake response must be a JSON object." };
  }

  const record = raw as Record<string, unknown>;
  if (!Array.isArray(record.lines) || record.lines.length === 0) {
    return {
      ok: false,
      lines: [],
      error: "Intake response must include at least one workload line.",
    };
  }

  if (record.lines.length > 10) {
    return {
      ok: false,
      lines: [],
      error: "Too many workload lines extracted (max 10).",
    };
  }

  const validated: ExtractedWorkloadLine[] = [];

  for (let i = 0; i < record.lines.length; i++) {
    const item = record.lines[i];
    if (!item || typeof item !== "object") {
      return { ok: false, lines: [], error: `Line ${i + 1} is not an object.` };
    }
    const obj = item as Record<string, unknown>;

    const label =
      typeof obj.label === "string" && obj.label.trim().length > 0
        ? obj.label.trim().slice(0, 80)
        : `Workload ${i + 1}`;

    const modelId = typeof obj.modelId === "string" ? obj.modelId.trim() : "";
    if (!VALID_MODEL_IDS.has(modelId)) {
      return {
        ok: false,
        lines: [],
        error: `Line ${i + 1} has unsupported modelId "${modelId}".`,
      };
    }

    const requestsPerMonth = toFiniteNumber(obj.requestsPerMonth);
    const avgInputTokens = toFiniteNumber(obj.avgInputTokens);
    const avgOutputTokens = toFiniteNumber(obj.avgOutputTokens);

    if (
      requestsPerMonth === null ||
      requestsPerMonth <= 0 ||
      avgInputTokens === null ||
      avgInputTokens <= 0 ||
      avgOutputTokens === null ||
      avgOutputTokens <= 0
    ) {
      return {
        ok: false,
        lines: [],
        error: `Line ${i + 1} must have positive requestsPerMonth, avgInputTokens, and avgOutputTokens.`,
      };
    }

    const taskType = obj.taskType as TaskType;
    if (!VALID_TASKS.has(taskType)) {
      return {
        ok: false,
        lines: [],
        error: `Line ${i + 1} has invalid taskType "${String(obj.taskType)}".`,
      };
    }

    const qualityRequirement = obj.qualityRequirement as QualityRequirement;
    if (!VALID_QUALITIES.has(qualityRequirement)) {
      return {
        ok: false,
        lines: [],
        error: `Line ${i + 1} has invalid qualityRequirement "${String(obj.qualityRequirement)}".`,
      };
    }

    const repeatedPrefixShare = toFiniteNumber(obj.repeatedPrefixShare) ?? 0;
    const batchEligibleShare = toFiniteNumber(obj.batchEligibleShare) ?? 0;

    const inferredFields = Array.isArray(obj.inferredFields)
      ? obj.inferredFields.filter((f): f is string => typeof f === "string")
      : [];

    validated.push({
      label,
      modelId,
      requestsPerMonth: Math.round(requestsPerMonth),
      avgInputTokens: Math.round(avgInputTokens),
      avgOutputTokens: Math.round(avgOutputTokens),
      taskType,
      qualityRequirement,
      repeatedPrefixShare: Math.min(1, Math.max(0, repeatedPrefixShare)),
      batchEligibleShare: Math.min(1, Math.max(0, batchEligibleShare)),
      inferredFields,
    });
  }

  return { ok: true, lines: validated };
}

/**
 * Parses raw LLM text as JSON and validates it against the workload schema.
 * Distinguishes invalid JSON syntax from schema validation failures.
 */
export function parseAndValidateIntakeText(content: string): {
  ok: boolean;
  lines: ExtractedWorkloadLine[];
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return {
      ok: false,
      lines: [],
      error: "AI output was not valid JSON. Please use the manual form.",
    };
  }
  return validateIntakePayload(parsed);
}
