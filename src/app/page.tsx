"use client";

import React, { useEffect, useState } from "react";
import { LeadCaptureForm } from "@/components/LeadCaptureForm";
import { ResultsView } from "@/components/ResultsView";
import {
  WorkloadLine,
  WorkloadReport,
  calculateWorkloadReport,
} from "@/lib/cost-engine";
import { ExtractedWorkloadLine } from "@/lib/intake-schema";
import {
  MODELS,
  PROVIDERS,
  ProviderId,
  QualityRequirement,
  TaskType,
  findModelById,
} from "@/lib/models";

const STORAGE_KEY = "tokentrim_workload_v1";

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: "line-1",
    label: "Customer Support Bot",
    modelId: "openai-gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.5,
    batchEligibleShare: 0,
  },
  {
    id: "line-2",
    label: "Nightly Ticket Tagger",
    modelId: "openai-gpt-6.3-astra",
    requestsPerMonth: 200_000,
    avgInputTokens: 400,
    avgOutputTokens: 60,
    taskType: "classification_extraction",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixShare: 0.2,
    batchEligibleShare: 1.0,
  },
];

export default function HomePage() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_LINES);
  const [hydrated, setHydrated] = useState(false);
  const [inferredMap, setInferredMap] = useState<Record<string, string[]>>({});
  const [plainInput, setPlainInput] = useState("");
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeNotice, setIntakeNotice] = useState<string | null>(null);
  const [report, setReport] = useState<WorkloadReport | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  // Persist form state across page reloads
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as WorkloadLine[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setLines(parsed);
          }
        }
      } catch {
        // Ignore corrupted localStorage
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore storage quota errors
    }
  }, [lines, hydrated]);

  async function handlePlainEnglishExtract(e: React.FormEvent) {
    e.preventDefault();
    if (!plainInput.trim()) return;
    setIntakeLoading(true);
    setIntakeNotice(null);
    setReport(null);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: plainInput }),
      });
      const data = (await res.json()) as {
        lines?: ExtractedWorkloadLine[];
        error?: string;
      };

      if (!res.ok || !data.lines) {
        setIntakeNotice(
          data.error ||
            "Could not parse with AI right now—please edit the manual form below."
        );
        return;
      }

      const nextInferred: Record<string, string[]> = {};
      const mapped: WorkloadLine[] = data.lines.map((item, idx) => {
        const id = `ai-${Date.now()}-${idx}`;
        nextInferred[id] = item.inferredFields;
        return {
          id,
          label: item.label,
          modelId: item.modelId,
          requestsPerMonth: item.requestsPerMonth,
          avgInputTokens: item.avgInputTokens,
          avgOutputTokens: item.avgOutputTokens,
          taskType: item.taskType,
          qualityRequirement: item.qualityRequirement,
          repeatedPrefixShare: item.repeatedPrefixShare,
          batchEligibleShare: item.batchEligibleShare,
        };
      });

      setLines(mapped);
      setInferredMap(nextInferred);
      setIntakeNotice(
        "Fields extracted! Review highlighted inferred values below, then click Calculate Savings."
      );
    } catch {
      setIntakeNotice(
        "Network error calling AI intake—please edit the manual form below."
      );
    } finally {
      setIntakeLoading(false);
    }
  }

  function updateLine(id: string, patch: Partial<WorkloadLine>) {
    setLines((prev) =>
      prev.map((line) => (line.id === id ? { ...line, ...patch } : line))
    );
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        label: `Workload ${prev.length + 1}`,
        modelId: "anthropic-claude-opus-5.5",
        requestsPerMonth: 25_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 250,
        taskType: "rag_qa",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.3,
        batchEligibleShare: 0,
      },
    ]);
  }

  function removeLine(id: string) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  }

  async function handleCalculate() {
    setCalcLoading(true);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          id?: string;
          report?: WorkloadReport;
        };
        if (data.report) {
          setReport(data.report);
          setReportId(data.id ?? null);
          return;
        }
      }
    } catch {
      // Fall back to local calculation if DB is unavailable
    } finally {
      setCalcLoading(false);
    }

    setReport(calculateWorkloadReport(lines));
    setReportId(null);
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Hero */}
        <header className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
            TokenTrim by Meterline &bull; Free LLM Cost Optimizer
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Cut your LLM API bill without guessing.
          </h1>
          <p className="max-w-2xl text-base text-slate-700">
            Describe your workload or enter usage to see estimated savings from
            model downgrades, caching, batching, and routing—no login required.
          </p>
          <p className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 shadow-sm">
            Built for teams spending $1k–$20k/mo on OpenAI, Anthropic, and
            Gemini &bull; 42% average list-price reduction across sample
            workloads <span className="font-semibold">(mocked for demo)</span>.
          </p>
        </header>

        {/* Plain-English AI Intake */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            1. Describe your workload in plain English (optional)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Example: &ldquo;We run a support bot on GPT-4-class models, about 40k
            chats a month, long system prompt, and a nightly job that tags 200k
            tickets.&rdquo;
          </p>
          <form onSubmit={handlePlainEnglishExtract} className="mt-4 space-y-3">
            <label htmlFor="plain-intake" className="sr-only">
              Describe your LLM workload
            </label>
            <textarea
              id="plain-intake"
              rows={3}
              maxLength={1500}
              value={plainInput}
              onChange={(e) => setPlainInput(e.target.value)}
              placeholder="Describe your models, monthly volume, prompt length, and tasks..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            <p className="text-[11px] text-slate-500">
              Your description is sent to Google&apos;s Gemini API (free tier,
              which may use inputs to improve Google products). Don&apos;t paste
              secrets or personal data.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={intakeLoading || !plainInput.trim()}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {intakeLoading ? "Extracting..." : "Extract Fields with AI"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setPlainInput(
                    "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
                  )
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Fill Example
              </button>
            </div>
          </form>
          {intakeNotice && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {intakeNotice}
            </p>
          )}
        </section>

        {/* Manual Workload Form */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                2. Review or edit your workload lines
              </h2>
              <p className="text-xs text-slate-600">
                All cost math runs deterministically from published per-1M-token
                prices.
              </p>
              <p className="mt-1 text-xs text-slate-600">
                TokenTrim is for pay-per-token API usage. If you only use a flat
                subscription (like a $20/month plan) or free models, your bill
                won&apos;t change.
              </p>
            </div>
            <button
              type="button"
              onClick={addLine}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              + Add Workload Line
            </button>
          </div>

          <div className="mt-5 space-y-5">
            {lines.map((line, index) => {
              const currentModel = findModelById(line.modelId) ?? MODELS[0];
              const providerModels = MODELS.filter(
                (m) => m.provider === currentModel.provider
              );
              const inferred = inferredMap[line.id] ?? [];
              const badge = (field: string) =>
                inferred.includes(field) ? (
                  <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                    Inferred
                  </span>
                ) : null;

              return (
                <div
                  key={line.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label={`Workload ${index + 1} name`}
                      value={line.label}
                      onChange={(e) =>
                        updateLine(line.id, { label: e.target.value })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900"
                    />
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLine(line.id)}
                        className="text-xs font-medium text-rose-700 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label
                        htmlFor={`${line.id}-provider`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Provider
                      </label>
                      <select
                        id={`${line.id}-provider`}
                        value={currentModel.provider}
                        onChange={(e) => {
                          const nextProvider = e.target.value as ProviderId;
                          const firstForProvider = MODELS.find(
                            (m) => m.provider === nextProvider
                          );
                          if (firstForProvider) {
                            updateLine(line.id, {
                              modelId: firstForProvider.id,
                            });
                          }
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      >
                        {PROVIDERS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`${line.id}-model`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Current Model{badge("modelId")}
                      </label>
                      <select
                        id={`${line.id}-model`}
                        value={line.modelId}
                        onChange={(e) =>
                          updateLine(line.id, { modelId: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      >
                        {providerModels.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} (${m.inputPer1M}/${m.outputPer1M})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`${line.id}-requests`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Requests / month{badge("requestsPerMonth")}
                      </label>
                      <input
                        id={`${line.id}-requests`}
                        type="number"
                        min={1}
                        value={line.requestsPerMonth}
                        onChange={(e) =>
                          updateLine(line.id, {
                            requestsPerMonth: Number(e.target.value) || 0,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${line.id}-task`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Task Type{badge("taskType")}
                      </label>
                      <select
                        id={`${line.id}-task`}
                        value={line.taskType}
                        onChange={(e) =>
                          updateLine(line.id, {
                            taskType: e.target.value as TaskType,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      >
                        <option value="chat">Chat Assistant</option>
                        <option value="classification_extraction">
                          Classification / Extraction
                        </option>
                        <option value="summarisation">Summarisation</option>
                        <option value="code_generation">Code Generation</option>
                        <option value="rag_qa">RAG / Q&amp;A</option>
                        <option value="agentic">Agentic / Multi-step</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`${line.id}-input-tokens`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Avg Input Tokens{badge("avgInputTokens")}
                      </label>
                      <input
                        id={`${line.id}-input-tokens`}
                        type="number"
                        min={1}
                        value={line.avgInputTokens}
                        onChange={(e) =>
                          updateLine(line.id, {
                            avgInputTokens: Number(e.target.value) || 0,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${line.id}-output-tokens`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Avg Output Tokens{badge("avgOutputTokens")}
                      </label>
                      <input
                        id={`${line.id}-output-tokens`}
                        type="number"
                        min={1}
                        value={line.avgOutputTokens}
                        onChange={(e) =>
                          updateLine(line.id, {
                            avgOutputTokens: Number(e.target.value) || 0,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${line.id}-quality`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Quality Requirement{badge("qualityRequirement")}
                      </label>
                      <select
                        id={`${line.id}-quality`}
                        value={line.qualityRequirement}
                        onChange={(e) =>
                          updateLine(line.id, {
                            qualityRequirement: e.target
                              .value as QualityRequirement,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      >
                        <option value="must_stay_frontier">
                          Must stay frontier
                        </option>
                        <option value="good_enough">Good enough is fine</option>
                        <option value="cheapest_that_works">
                          Cheapest that works
                        </option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor={`${line.id}-cached`}
                          className="block text-xs font-medium text-slate-700"
                        >
                          Cached %{badge("repeatedPrefixShare")}
                        </label>
                        <input
                          id={`${line.id}-cached`}
                          type="number"
                          min={0}
                          max={100}
                          value={Math.round(line.repeatedPrefixShare * 100)}
                          onChange={(e) =>
                            updateLine(line.id, {
                              repeatedPrefixShare:
                                Math.min(100, Math.max(0, Number(e.target.value))) /
                                100,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
                        />
                        <p className="mt-1 text-[11px] leading-snug text-slate-500">
                          A repeated system prompt can be reused at a lower price.
                        </p>
                      </div>
                      <div>
                        <label
                          htmlFor={`${line.id}-batch`}
                          className="block text-xs font-medium text-slate-700"
                        >
                          Batch %{badge("batchEligibleShare")}
                        </label>
                        <input
                          id={`${line.id}-batch`}
                          type="number"
                          min={0}
                          max={100}
                          value={Math.round(line.batchEligibleShare * 100)}
                          onChange={(e) =>
                            updateLine(line.id, {
                              batchEligibleShare:
                                Math.min(100, Math.max(0, Number(e.target.value))) /
                                100,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
                        />
                        <p className="mt-1 text-[11px] leading-snug text-slate-500">
                          Requests that can wait up to 24 hours get a discount where the provider offers one.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCalculate}
              disabled={calcLoading}
              className="rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
            >
              {calcLoading ? "Calculating..." : "Calculate Savings"}
            </button>
          </div>
        </section>

        {report && (
          <>
            <ResultsView report={report} reportId={reportId} />
            <LeadCaptureForm report={report} reportId={reportId} />
          </>
        )}

        {/* FAQ */}
        <section
          aria-label="Frequently Asked Questions"
          className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <h2 className="text-lg font-semibold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 divide-y divide-slate-200 text-sm text-slate-700">
            <div className="py-3">
              <h3 className="font-semibold text-slate-900">
                1. Is my data stored?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Clicking Calculate Savings saves your workload lines and result
                under a random 10-character ID in Supabase so your /r/[id]
                share link works (public pages never show email or company
                data). Submitting the optional lead form saves your email,
                company, role, and spend band. Plain-English AI intake sends
                only your description text to Google&apos;s Gemini API (free
                tier, which may use inputs to improve Google products—don&apos;t
                paste secrets or personal data) and logs a SHA-256 hashed IP +
                daily count for rate limiting. Your form draft stays in browser
                localStorage. No deletion policy yet.
              </p>
            </div>
            <div className="py-3">
              <h3 className="font-semibold text-slate-900">
                2. How accurate is this?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                All figures are estimates from published per-1M-token list
                prices and deterministic sequential math, not billing
                guarantees. Caching assumes a 5% cache-write refresh share,
                frontier routing assumes 35% easy prompts, Meterline assumes a
                20% committed discount, and model tier placements involve
                judgment.
              </p>
            </div>
            <div className="py-3">
              <h3 className="font-semibold text-slate-900">
                3. Who is TokenTrim for?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                TokenTrim is for teams and builders paying per-token LLM API
                bills. If you only use a flat subscription (such as a $20/month
                plan) or free models, your bill will not change.
              </p>
            </div>
            <div className="py-3">
              <h3 className="font-semibold text-slate-900">
                4. Does it work if AI intake is unavailable?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Yes. AI extraction is optional and capped daily. All cost math
                runs deterministically in TypeScript without an LLM call, and any
                error falls back to the manual form.
              </p>
            </div>
            <div className="py-3">
              <h3 className="font-semibold text-slate-900">
                5. How does Meterline&apos;s extra 20% discount work?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                TokenTrim separates list-price optimizations (downgrades,
                caching, batching, routing) from Meterline&apos;s 20%
                committed-use discount so you can evaluate both independently.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
