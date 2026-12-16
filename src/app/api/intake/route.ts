import { NextRequest, NextResponse } from "next/server";
import { validateIntakePayload } from "@/lib/intake-schema";
import { MODELS } from "@/lib/models";
import {
  MAX_INTAKE_INPUT_CHARS,
  canSpendToday,
  checkAndRecordRateLimit,
  recordSpendToday,
} from "@/lib/rate-limit";

const MODEL_IDS_LIST = MODELS.map((m) => `${m.id} (${m.providerName} ${m.name}, tier=${m.tier})`).join("\n");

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
- If they mention "long system prompt" or "shared context", set repeatedPrefixShare around 0.4–0.6 and list it in "inferredFields" if exact % wasn't given.
- If they mention "nightly", "batch", or "offline", set batchEligibleShare to 1.0 (or 0.8) and list it in "inferredFields" if exact % wasn't given.
- Never invent extra workloads not implied by the user.`;

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  const rateCheck = checkAndRecordRateLimit(ip);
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
      { error: "Please describe your LLM workload first.", fallbackToManual: false },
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

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "AI intake is currently turned off (no server API key configured). Please fill out the manual form below.",
        fallbackToManual: true,
      },
      { status: 503 }
    );
  }

  // Conservative upper-bound estimate per intake call (~$0.002)
  if (!canSpendToday(0.005)) {
    return NextResponse.json(
      {
        error:
          "Daily AI intake budget ($5/day) has been reached. Please use the manual workload form below.",
        fallbackToManual: true,
      },
      { status: 503 }
    );
  }

  const modelName = process.env.OPENAI_INTAKE_MODEL?.trim() || "gpt-4o-mini";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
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

    // Track conservative spend
    const promptTok = data.usage?.prompt_tokens ?? 600;
    const compTok = data.usage?.completion_tokens ?? 300;
    recordSpendToday((promptTok * 0.15 + compTok * 0.6) / 1_000_000);

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        {
          error: "AI intake returned an empty response. Please use the manual form.",
          fallbackToManual: true,
        },
        { status: 502 }
      );
    }

    const parsedJson: unknown = JSON.parse(content);
    const validation = validateIntakePayload(parsedJson);
    if (!validation.ok) {
      return NextResponse.json(
        {
          error: `AI output failed schema validation (${validation.error}). Please use the manual form.`,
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
