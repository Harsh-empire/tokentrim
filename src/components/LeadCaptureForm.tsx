"use client";

import React, { useState } from "react";
import { WorkloadReport } from "@/lib/cost-engine";

interface LeadCaptureFormProps {
  report: WorkloadReport;
  reportId?: string | null;
}

export function LeadCaptureForm({ report, reportId }: LeadCaptureFormProps) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const isLowSavings = report.isLowSavings;
  const isHighSavings = report.isHighSavings;

  const heading = isLowSavings
    ? "Tell me when prices drop for my stack"
    : isHighSavings
    ? "Email this report & talk to Meterline"
    : "Email me a copy of this report";

  const buttonLabel = isLowSavings
    ? "Notify me on price drops"
    : isHighSavings
    ? "Talk to Meterline & Email Report"
    : "Send Report Link";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setStatusMessage(null);
    setIsError(false);

    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: reportId ?? null,
          email: email.trim(),
          company: company.trim(),
          role: role.trim(),
          spendBand,
        }),
      });

      const data = (await res.json()) as {
        saved?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok) {
        setIsError(true);
        setStatusMessage(
          data.error || "Could not submit right now. Please try again."
        );
        return;
      }

      setStatusMessage(data.message || "Saved! Check your inbox.");
    } catch {
      setIsError(true);
      setStatusMessage("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Save or Email Report"
      className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{heading}</h3>
          <p className="mt-1 text-sm text-slate-600">
            {isLowSavings
              ? "Your current stack is already lean. Leave your email and we will alert you if cheaper models or caching tiers launch for your workload."
              : isHighSavings
              ? "You have over $1,000/month in potential savings. Get the report link in your inbox and optionally connect with Meterline for committed-rate discounts."
              : "Get a direct link to this optimization breakdown in your inbox."}
          </p>
        </div>

        {isHighSavings && (
          <a
            href="#lead-email"
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Talk to Meterline
          </a>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="lead-email"
            className="block text-xs font-medium text-slate-700"
          >
            Work Email *
          </label>
          <input
            id="lead-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-company"
            className="block text-xs font-medium text-slate-700"
          >
            Company (optional)
          </label>
          <input
            id="lead-company"
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Acme AI"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-role"
            className="block text-xs font-medium text-slate-700"
          >
            Role (optional)
          </label>
          <input
            id="lead-role"
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="CTO / ML Engineer"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-spend"
            className="block text-xs font-medium text-slate-700"
          >
            Monthly LLM Spend (optional)
          </label>
          <select
            id="lead-spend"
            value={spendBand}
            onChange={(e) => setSpendBand(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          >
            <option value="">Select spend band</option>
            <option value="under_500">Under $500 / mo</option>
            <option value="500_5k">$500 – $5,000 / mo</option>
            <option value="5k_25k">$5,000 – $25,000 / mo</option>
            <option value="25k_plus">$25,000+ / mo</option>
          </select>
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading || !email.trim()}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "Sending..." : buttonLabel}
          </button>

          {statusMessage && (
            <p
              className={`text-sm font-medium ${
                isError ? "text-rose-700" : "text-emerald-800"
              }`}
            >
              {statusMessage}
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
