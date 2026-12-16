import { ImageResponse } from "next/og";
import { loadPublicReport } from "./page";

export const runtime = "nodejs";
export const alt = "TokenTrim LLM Cost Optimization Report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function fmtAnnualUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const saved = await loadPublicReport(id);

  const headline = saved
    ? `You could save ${fmtAnnualUsd(saved.result.totalAnnualSavings)}/yr on LLM costs`
    : "See how much you could save on LLM costs";

  const subline = saved
    ? `${fmtAnnualUsd(saved.result.totalCurrentMonthlyCost)}/mo -> ${fmtAnnualUsd(saved.result.totalOptimisedMonthlyCost)}/mo with model downgrades, caching & batching`
    : "Instant, math-backed LLM cost breakdown with no login required.";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          padding: "64px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: "28px",
            fontWeight: 700,
            color: "#34d399",
          }}
        >
          <span>TokenTrim</span>
          <span style={{ color: "#94a3b8", fontWeight: 400 }}>by Meterline</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.15,
              color: "#ffffff",
            }}
          >
            {headline}
          </div>
          <div style={{ fontSize: "28px", color: "#cbd5e1", lineHeight: 1.4 }}>
            {subline}
          </div>
        </div>

        <div style={{ fontSize: "22px", color: "#94a3b8" }}>
          Free LLM Cost Optimizer &bull; Report #{id}
        </div>
      </div>
    ),
    { ...size }
  );
}
