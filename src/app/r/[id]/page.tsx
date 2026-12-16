import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResultsView } from "@/components/ResultsView";
import { WorkloadReport } from "@/lib/cost-engine";
import { getSupabaseServerClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const saved = await loadPublicReport(id);

  if (!saved) {
    return {
      title: "Report Not Found | TokenTrim",
      description: "Free LLM cost optimization calculator by Meterline.",
    };
  }

  const annual = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(saved.result.totalAnnualSavings);

  const title = `You could save ${annual}/yr on LLM costs | TokenTrim`;
  const description = `Optimise monthly LLM spend from $${Math.round(
    saved.result.totalCurrentMonthlyCost
  )}/mo to $${Math.round(
    saved.result.totalOptimisedMonthlyCost
  )}/mo using model downgrades, prompt caching, and batching.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export async function loadPublicReport(
  id: string
): Promise<{ id: string; result: WorkloadReport } | null> {
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(id)) return null;

  const supabase = getSupabaseServerClient();
  if (!supabase) return null;

  // Never select leads, email, or company data on the public report page.
  const { data, error } = await supabase
    .from("reports")
    .select("id, result")
    .eq("id", id)
    .maybeSingle();

  if (error || !data || !data.result) return null;

  return {
    id: data.id as string,
    result: data.result as WorkloadReport,
  };
}

export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const saved = await loadPublicReport(id);

  if (!saved) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
              TokenTrim by Meterline &bull; Shared Optimization Report
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              LLM Cost Optimization Breakdown
            </h1>
          </div>

          <Link
            href="/"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-100"
          >
            Create your own report &rarr;
          </Link>
        </header>

        <ResultsView report={saved.result} reportId={saved.id} />
      </div>
    </main>
  );
}
