import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn().mockResolvedValue({ data: 1, error: null });
const insertMock = vi.fn().mockResolvedValue({ error: null });
const fromMock = vi.fn().mockReturnValue({ insert: insertMock });

vi.mock("../supabase", () => ({
  getSupabaseServerClient: () => ({
    rpc: rpcMock,
    from: fromMock,
  }),
}));

describe("POST /api/lead", () => {
  it("calls increment_ip_rate_limit with p_ip_hash and p_bucket_hour", async () => {
    const { POST } = await import("../../app/api/lead/route");

    const req = new NextRequest("http://localhost:3000/api/lead", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "203.0.113.42",
      },
      body: JSON.stringify({
        reportId: "abc1234567",
        email: "founder@example.com",
        company: "Acme",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    expect(rpcMock).toHaveBeenCalledWith("increment_ip_rate_limit", {
      p_ip_hash: expect.stringMatching(/^[a-f0-9]{64}$/),
      p_bucket_hour: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/),
    });
  });
});
