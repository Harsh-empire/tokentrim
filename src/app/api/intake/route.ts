import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { parseAndValidateIntakeText } from "@/lib/intake-schema";
import { MODELS } from "@/lib/models";
import {
  INTAKE_MODEL_INPUT_PRICE_PER_M,
  INTAKE_MODEL_OUTPUT_PRICE_PER_M,
  MAX_INTAKE_INPUT_CHARS,
  canSpendInMemory,
  checkAndRecordMemoryRateLimit,
  recordSpendInMemory,
} from "@/lib/rate-limit";

const MODEL_IDS_LIST = MODELS.map(
  (m) => `${m.id} (${m.providerName} ${m.name}, tier=${m.tier})`
).join("\n");

export const INTAKE_SYSTEM_PROMPT = `You extract structured LLM workload specifications from a user's plain-English description.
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

Allowed modelId values:
${MODEL_IDS_LIST}

Rules:
- If the user mentions GPT-4 / GPT-4o / flagship OpenAI, map to "openai-gpt-6.3-astra"; GPT-4o-mini / small OpenAI -> "openai-gpt-6-luna".
- If the user omits token counts, estimate reasonable defaults for the task (e.g. chat: 1200 input / 350 output; classification: 400 input / 60 output) and include "avgInputTokens" and "avgOutputTokens" in "inferredFields".
- If they mention "long system prompt" or "shared context", set repeatedPrefixShare around 0.4-0.6 and list it in "inferredFields" if exact % wasn't given.
- If they mention "nightly", "batch", or "offline", set batchEligibleShare to 1.0 (or 0.8) and list it in "inferredFields" if exact % wasn't given.
- Never invent extra workloads not implied by the user.`;

export function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex");
}

export async function POST(req: NextRequest) {
  const rawIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const ipHash = hashIp(rawIp);

  const rateCheck = checkAndRecordMemoryRateLimit(ipHash);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Please use the manual workload form below.",
        fallbackToManual: true,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateCheck.retryAfterSeconds ?? 3600),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body.", fallbackToManual: true },
      { status: 400 }
    );
  }

  const description =
    typeof (body as Record<string, unknown>)?.description === "string"
      ? ((body as Record<string, unknown>).description as string).trim()
      : "";

  if (!description) {
    return NextResponse.json(
      {
        error: "Please describe your LLM workload first.",
        fallbackToManual: false,
      },
      { status: 400 }
    );
  }

  if (description.length > MAX_INTAKE_INPUT_CHARS) {
    return NextResponse.json(
      {
        error: `Description is too long (max ${MAX_INTAKE_INPUT_CHARS} characters).`,
        fallbackToManual: false,
      },
      { status: 400 }
    );
  }

  const apiKey = (
    process.env.LLM_API_KEY ||
    process.env.OPENAI_API_KEY ||
    ""
  ).trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "AI intake is turned off (no LLM_API_KEY configured). Please fill out the manual form below.",
        fallbackToManual: true,
      },
      { status: 503 }
    );
  }

  const baseUrl = (
    process.env.LLM_BASE_URL ||
    "https://generativelanguage.googleapis.com/v1beta/openai"
  ).replace(/\/+$/, "");
  const modelName = (
    process.env.LLM_MODEL ||
    process.env.OPENAI_INTAKE_MODEL ||
    "gemini-2.5-flash"
  ).trim();

  const estimatedUpperCost =
    (1200 * INTAKE_MODEL_INPUT_PRICE_PER_M +
      900 * INTAKE_MODEL_OUTPUT_PRICE_PER_M) /
    1_000_000;

  if (!canSpendInMemory(estimatedUpperCost)) {
    return NextResponse.json(
      {
        error:
          "Daily AI intake limit has been reached. Please use the manual workload form below.",
        fallbackToManual: true,
      },
      { status: 503 }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: modelName,
        temperature: 0.1,
        max_tokens: 900,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: description },
        ],
      }),
      signal: controller.signal,
    });

    if (resp.status === 429) {
      return NextResponse.json(
        {
          error:
            "Free-tier AI rate limit reached right now. Please use the manual workload form below.",
          fallbackToManual: true,
        },
        { status: 429 }
      );
    }

    if (!resp.ok) {
      return NextResponse.json(
        {
          error: `AI intake failed (HTTP ${resp.status}). Falling back to manual form.`,
          fallbackToManual: true,
        },
        { status: 502 }
      );
    }

    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const promptTok = data.usage?.prompt_tokens ?? 600;
    const compTok = data.usage?.completion_tokens ?? 300;
    const actualCost =
      (promptTok * INTAKE_MODEL_INPUT_PRICE_PER_M +
        compTok * INTAKE_MODEL_OUTPUT_PRICE_PER_M) /
      1_000_000;
    recordSpendInMemory(actualCost);

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        {
          error:
            "AI intake returned an empty response. Please use the manual form.",
          fallbackToManual: true,
        },
        { status: 502 }
      );
    }

    const validation = parseAndValidateIntakeText(content);
    if (!validation.ok) {
      return NextResponse.json(
        {
          error: validation.error,
          fallbackToManual: true,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ lines: validation.lines });
  } catch {
    return NextResponse.json(
      {
        error:
          "AI intake timed out or could not reach the provider. Please use the manual form.",
        fallbackToManual: true,
      },
      { status: 504 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
