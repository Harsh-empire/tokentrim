import { NextRequest, NextResponse } from "next/server";
import { calculateWorkloadReport } from "@/lib/cost-engine";
import { generateReportId, reportRequestSchema } from "@/lib/report-schema";
import { getSupabaseServerClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = reportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid workload lines.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Report storage is not configured." },
      { status: 503 }
    );
  }

  // Always recompute the report server-side; never trust client-computed totals.
  const report = calculateWorkloadReport(parsed.data.lines);
  const id = generateReportId();

  const { error } = await supabase.from("reports").insert({
    id,
    lines: parsed.data.lines,
    result: report,
  });

  if (error) {
    return NextResponse.json(
      { error: "Could not save report. Please try again." },
      { status: 503 }
    );
  }

  return NextResponse.json({ id, report });
}
