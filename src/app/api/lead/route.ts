import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { hashIp } from "../../../lib/ip";
import { getHourBucketIso } from "../../../lib/rate-limit";
import { getSupabaseServerClient } from "../../../lib/supabase";

const leadSchema = z.object({
  reportId: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{6,32}$/)
    .nullable()
    .optional(),
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  company: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(120).optional().default(""),
  spendBand: z
    .enum(["under_500", "500_5k", "5k_25k", "25k_plus", ""])
    .optional()
    .default(""),
});

const LEAD_IP_LIMIT_PER_HOUR = 15;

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

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Please check your form details.",
      },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Lead storage is not configured." },
      { status: 503 }
    );
  }

  // Per-IP hourly rate limit (fail closed if DB check fails)
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : "unknown";
  const ipHash = hashIp(`lead:${ip}`);
  const bucketHour = getHourBucketIso();

  const { data: ipCount, error: rateErr } = await supabase.rpc(
    "increment_ip_rate_limit",
    {
      p_ip_hash: ipHash,
      p_bucket_hour: bucketHour,
    }
  );

  if (rateErr || typeof ipCount !== "number") {
    return NextResponse.json(
      { error: "Rate limit check unavailable. Please try again shortly." },
      { status: 503 }
    );
  }

  if (ipCount > LEAD_IP_LIMIT_PER_HOUR) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again in an hour." },
      { status: 429 }
    );
  }

  const { reportId, email, company, role, spendBand } = parsed.data;

  const { error: insertErr } = await supabase.from("leads").insert({
    report_id: reportId ?? null,
    email,
    company: company || null,
    role: role || null,
    spend_band: spendBand || null,
  });

  if (insertErr) {
    return NextResponse.json(
      { error: "Could not save your request. Please try again." },
      { status: 503 }
    );
  }

  const origin = req.nextUrl.origin;
  const reportUrl = reportId ? `${origin}/r/${reportId}` : origin;
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (!resendKey) {
    return NextResponse.json({
      saved: true,
      emailSent: false,
      message:
        "Saved! Email delivery is not configured, so please bookmark your report link.",
    });
  }

  try {
    const resend = new Resend(resendKey);
    const fromAddress =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      "TokenTrim <onboarding@resend.dev>";

    const { error: emailErr } = await resend.emails.send({
      from: fromAddress,
      to: email,
      subject: "Your TokenTrim LLM Cost Optimization Report",
      html: `
        <div style="font-family: sans-serif; line-height: 1.6; color: #0f172a;">
          <h2>Your TokenTrim Optimization Report</h2>
          <p>Thanks for using TokenTrim by Meterline.</p>
          <p>You can view or share your full breakdown anytime at:</p>
          <p><a href="${reportUrl}">${reportUrl}</a></p>
          <p style="color: #475569; font-size: 13px;">
            Note: All recommendations keep your workload on models that meet your quality setting.
          </p>
        </div>
      `,
    });

    if (emailErr) {
      return NextResponse.json({
        saved: true,
        emailSent: false,
        message:
          "Your details are saved! We could not send the email right now (sandbox restriction or provider error), so please use Copy link above.",
      });
    }

    return NextResponse.json({
      saved: true,
      emailSent: true,
      message: "Sent! Check your inbox for your TokenTrim report link.",
    });
  } catch {
    return NextResponse.json({
      saved: true,
      emailSent: false,
      message:
        "Your details are saved! Email delivery failed temporarily, so please use Copy link above.",
    });
  }
}
