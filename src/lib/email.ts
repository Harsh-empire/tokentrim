import nodemailer from "nodemailer";
import { Resend } from "resend";

export interface SendReportEmailResult {
  emailSent: boolean;
  provider: "smtp" | "resend" | "none";
  reason?: "not_configured" | "send_failed";
}

export interface EmailTransportDeps {
  sendSmtp?: (opts: {
    host: string;
    port: number;
    user: string;
    pass: string;
    from: string;
    to: string;
    subject: string;
    html: string;
  }) => Promise<void>;
  sendResend?: (opts: {
    apiKey: string;
    from: string;
    to: string;
    subject: string;
    html: string;
  }) => Promise<{ error: unknown }>;
}

function buildReportEmailHtml(reportUrl: string): string {
  return `
    <div style="font-family: sans-serif; line-height: 1.6; color: #0f172a;">
      <h2>Your TokenTrim Optimization Report</h2>
      <p>Thanks for using TokenTrim by Meterline.</p>
      <p>You can view or share your full breakdown anytime at:</p>
      <p><a href="${reportUrl}">${reportUrl}</a></p>
      <p style="color: #475569; font-size: 13px;">
        Note: All recommendations keep your workload on models that meet your quality setting.
      </p>
    </div>
  `;
}

/**
 * Sends a report link via SMTP (preferred when SMTP_HOST/USER/PASS are set)
 * or Resend (fallback when RESEND_API_KEY is set). Never throws or logs secrets.
 */
export async function sendReportEmail(
  to: string,
  reportUrl: string,
  deps?: EmailTransportDeps
): Promise<SendReportEmailResult> {
  const subject = "Your TokenTrim LLM Cost Optimization Report";
  const html = buildReportEmailHtml(reportUrl);

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number(process.env.SMTP_PORT) || 465;

  if (smtpHost && smtpUser && smtpPass) {
    const from = process.env.EMAIL_FROM?.trim() || smtpUser;
    try {
      if (deps?.sendSmtp) {
        await deps.sendSmtp({
          host: smtpHost,
          port: smtpPort,
          user: smtpUser,
          pass: smtpPass,
          from,
          to,
          subject,
          html,
        });
      } else {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: true,
          auth: { user: smtpUser, pass: smtpPass },
        });
        await transporter.sendMail({ from, to, subject, html });
      }
      return { emailSent: true, provider: "smtp" };
    } catch {
      return { emailSent: false, provider: "smtp", reason: "send_failed" };
    }
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const from =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      "TokenTrim <onboarding@resend.dev>";
    try {
      let error: unknown = null;
      if (deps?.sendResend) {
        ({ error } = await deps.sendResend({
          apiKey: resendKey,
          from,
          to,
          subject,
          html,
        }));
      } else {
        const resend = new Resend(resendKey);
        ({ error } = await resend.emails.send({
          from,
          to,
          subject,
          html,
        }));
      }
      if (error) {
        return {
          emailSent: false,
          provider: "resend",
          reason: "send_failed",
        };
      }
      return { emailSent: true, provider: "resend" };
    } catch {
      return { emailSent: false, provider: "resend", reason: "send_failed" };
    }
  }

  return { emailSent: false, provider: "none", reason: "not_configured" };
}
