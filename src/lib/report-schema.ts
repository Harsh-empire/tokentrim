import crypto from "crypto";
import { z } from "zod";
import { findModelById } from "./models";

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().min(1).max(120),
  modelId: z
    .string()
    .min(1)
    .refine((id) => Boolean(findModelById(id)), {
      message: "Unknown modelId",
    }),
  requestsPerMonth: z.number().finite().min(1).max(10_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(10_000_000),
  avgOutputTokens: z.number().finite().min(1).max(10_000_000),
  taskType: z.enum([
    "chat",
    "classification_extraction",
    "summarisation",
    "code_generation",
    "rag_qa",
    "agentic",
  ]),
  qualityRequirement: z.enum([
    "must_stay_frontier",
    "good_enough",
    "cheapest_that_works",
  ]),
  repeatedPrefixShare: z.number().finite().min(0).max(1),
  batchEligibleShare: z.number().finite().min(0).max(1),
});

export const reportRequestSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(20),
});

const ID_ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Generates a random 10-character alphanumeric report ID. */
export function generateReportId(): string {
  const bytes = crypto.randomBytes(10);
  let out = "";
  for (let i = 0; i < 10; i++) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}
