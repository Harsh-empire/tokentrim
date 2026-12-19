import { afterEach, describe, expect, it, vi } from "vitest";
import { sendReportEmail } from "../email";

describe("sendReportEmail", () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("uses SMTP when SMTP_HOST, SMTP_USER, and SMTP_PASS are set", async () => {
    process.env.SMTP_HOST = "smtp.gmail.com";
    process.env.SMTP_PORT = "465";
    process.env.SMTP_USER = "demo@gmail.com";
    process.env.SMTP_PASS = "app-password";
    process.env.EMAIL_FROM = "TokenTrim <demo@gmail.com>";
    process.env.RESEND_API_KEY = "re_test_key";

    const sendSmtp = vi.fn().mockResolvedValue(undefined);
    const sendResend = vi.fn();

    const res = await sendReportEmail(
      "user@example.com",
      "https://tokentrim-ten.vercel.app/r/abc1234567",
      { sendSmtp, sendResend }
    );

    expect(res).toEqual({ emailSent: true, provider: "smtp" });
    expect(sendSmtp).toHaveBeenCalledOnce();
    expect(sendResend).not.toHaveBeenCalled();
  });

  it("uses Resend when only RESEND_API_KEY is set", async () => {
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    process.env.RESEND_API_KEY = "re_test_key";

    const sendSmtp = vi.fn();
    const sendResend = vi.fn().mockResolvedValue({ error: null });

    const res = await sendReportEmail(
      "user@example.com",
      "https://tokentrim-ten.vercel.app/r/abc1234567",
      { sendSmtp, sendResend }
    );

    expect(res).toEqual({ emailSent: true, provider: "resend" });
    expect(sendResend).toHaveBeenCalledOnce();
    expect(sendSmtp).not.toHaveBeenCalled();
  });

  it("returns emailSent: false without throwing when transport fails", async () => {
    process.env.SMTP_HOST = "smtp.gmail.com";
    process.env.SMTP_USER = "demo@gmail.com";
    process.env.SMTP_PASS = "app-password";

    const sendSmtp = vi.fn().mockRejectedValue(new Error("SMTP auth error"));

    const res = await sendReportEmail(
      "user@example.com",
      "https://tokentrim-ten.vercel.app/r/abc1234567",
      { sendSmtp }
    );

    expect(res).toEqual({
      emailSent: false,
      provider: "smtp",
      reason: "send_failed",
    });
  });
});
