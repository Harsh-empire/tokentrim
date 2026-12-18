"use client";

import React, { useState } from "react";
import { WorkloadReport } from "@/lib/cost-engine";

const PRICING_SOURCES = [
  { provider: "OpenAI", url: "https://openai.com/api/pricing/", checked: "2026-12-15" },
  { provider: "Anthropic", url: "https://www.anthropic.com/pricing", checked: "2026-12-15" },
  { provider: "Google (Gemini)", url: "https://ai.google.dev/gemini-api/docs/pricing", checked: "2026-12-15" },
  { provider: "Mistral AI", url: "https://mistral.ai/technology/#pricing", checked: "2026-12-15" },
  { provider: "DeepSeek", url: "https://api-docs.deepseek.com/quick_start/pricing", checked: "2026-12-15" },
  { provider: "Groq (Llama)", url: "https://console.groq.com/docs/models", checked: "2026-12-15" },
];

function fmtUsd(val: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: val >= 100 ? 0 : 2,
  }).format(val);
}

interface ResultsViewProps {
  report: WorkloadReport;
  reportId?: string | null;
}

export function ResultsView({ report, reportId }: ResultsViewProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyLink() {
    if (!reportId) return;
    const url = `${window.location.origin}/r/${reportId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const levers = [
    { label: "Model Downgrade", value: report.totalLevers.downgradeSavings, color: "bg-emerald-500" },
    { label: "Prompt Caching", value: report.totalLevers.cachingSavings, color: "bg-sky-500" },
    { label: "Batch Pricing (24h)", value: report.totalLevers.batchSavings, color: "bg-indigo-500" },
    { label: "Small-Model Routing", value: report.totalLevers.routingSavings, color: "bg-amber-500" },
    { label: "Meterline (-20% Committed)", value: report.totalLevers.meterlineDiscountSavings, color: "bg-teal-600" },
  ];

  const maxLever = Math.max(1, ...levers.map((l) => l.value));

  return (
    <section
      aria-label="Optimization Results"
      className="mt-10 space-y-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      {reportId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs text-slate-600">
            Shareable report link:{" "}
            <span className="font-mono font-medium text-slate-900">
              /r/{reportId}
            </span>
          </p>
          <button
            type="button"
            onClick={handleCopyLink}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            {copied ? "Copied!" : "Copy link"}
          </button>
        </div>
      )}
      {/* Headline Numbers */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
            Current Monthly Spend
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {fmtUsd(report.totalCurrentMonthlyCost)}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
            Optimised Monthly (List)
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-900">
            {fmtUsd(report.totalOptimisedMonthlyCost)}
          </p>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-teal-800">
            Annual Savings (List)
          </p>
          <p className="mt-1 text-2xl font-bold text-teal-900">
            {fmtUsd(report.totalAnnualSavings)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-900 bg-slate-900 p-4 text-white">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-300">
            With Meterline (-20%)
          </p>
          <p className="mt-1 text-2xl font-bold">
            {fmtUsd(report.totalWithMeterlineMonthlyCost)}/mo
          </p>
          <p className="text-xs text-emerald-300">
            Save {fmtUsd(report.totalAnnualSavingsWithMeterline)}/yr total
          </p>
        </div>
      </div>

      {/* Honest threshold banner */}
      {report.isHighSavings && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
          <p className="font-semibold">
            High-impact savings detected ({fmtUsd(report.totalMonthlySavings)}/mo at list prices).
          </p>
          <p className="mt-1">
            Teams at your volume can capture an extra 20% committed-use discount ({" "}
            {fmtUsd(report.totalWithMeterlineMonthlyCost)}/mo) and automatic routing via Meterline.
          </p>
        </div>
      )}

      {report.isLowSavings && (
        <div className="rounded-xl border border-slate-300 bg-slate-50 p-4 text-sm text-slate-800">
          <p className="font-semibold">Your setup is already lean (under $50/mo in potential savings).</p>
          <p className="mt-1">
            We won&apos;t invent artificial savings. Save your report below to get notified when provider prices drop for your stack.
          </p>
        </div>
      )}

      {/* Lever Contribution Chart */}
      <div>
        <h3 className="text-base font-semibold text-slate-900">
          Monthly Savings by Lever (No Double-Counting)
        </h3>
        <div className="mt-3 space-y-3">
          {levers.map((lever) => {
            const pct = Math.round((lever.value / maxLever) * 100);
            return (
              <div key={lever.label} className="space-y-1">
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span>{lever.label}</span>
                  <span>{fmtUsd(lever.value)}/mo</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${lever.color}`}
                    style={{ width: `${Math.max(lever.value > 0 ? 3 : 0, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-line Breakdown & Top 3 Options */}
      <div className="space-y-6">
        <h3 className="text-base font-semibold text-slate-900">
          Per-Workload Breakdown
        </h3>
        {report.lines.map((line) => (
          <div
            key={line.lineId}
            className="rounded-xl border border-slate-200 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-base font-semibold text-slate-900">
                {line.label}
              </h4>
              <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-900">
                Save {fmtUsd(line.monthlySavings)}/mo
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-700">
              <span className="font-medium">{line.currentModel.name}</span> (
              {fmtUsd(line.currentMonthlyCost)}/mo) &rarr;{" "}
              <span className="font-medium text-emerald-800">
                {line.recommendedModel.name}
              </span>{" "}
              ({fmtUsd(line.optimisedMonthlyCost)}/mo)
            </p>
            <p className="mt-1 text-xs text-slate-600">{line.reason}</p>

            {/* Top 3 Model Options */}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {line.topThreeOptions.map((opt) => (
                <div
                  key={opt.model.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-slate-900">
                      {opt.model.name}
                    </span>
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-800">
                      {opt.model.tier}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-slate-800">
                    {fmtUsd(opt.monthlyCost)}/mo raw
                  </p>
                  <p className="mt-1 text-slate-600">{opt.tradeOff}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* How we calculate this (Trust Panel) */}
      <details className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
        <summary className="cursor-pointer font-semibold text-slate-900">
          How we calculate this (pricing sources &amp; methodology)
        </summary>
        <div className="mt-3 space-y-2">
          <p>
            All figures are estimates from published list prices and
            deterministic sequential math (downgrade &rarr; prompt caching
            &rarr; 24h batch &rarr; routing &rarr; Meterline 20% discount), not
            guarantees.
          </p>
          <ul className="space-y-1">
            {PRICING_SOURCES.map((src) => (
              <li key={src.provider}>
                <span className="font-medium text-slate-900">
                  {src.provider}:
                </span>{" "}
                <a
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-slate-900"
                >
                  {src.url}
                </a>{" "}
                <span className="text-slate-500">
                  (checked {src.checked})
                </span>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </section>
  );
}
