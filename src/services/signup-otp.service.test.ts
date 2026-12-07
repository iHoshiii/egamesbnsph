import { beforeEach, describe, expect, it, vi } from "vitest";

const sendMock = vi.fn();

vi.mock("@/lib/redis", () => ({
  getRedisClient: () => null,
}));

vi.mock("@/lib/email/brevo", () => ({
  sendBrevoEmail: (...args: unknown[]) => sendMock(...args),
}));

import {
  consumeSignupOtp,
  createAndSendSignupOtp,
  generateSixDigitOtp,
  resendSignupOtp,
} from "./signup-otp.service";

describe("signup-otp.service", () => {
  beforeEach(() => {
    sendMock.mockReset();
    sendMock.mockResolvedValue({ ok: true });
    const g = globalThis as unknown as { __signupOtpMem?: Map<string, unknown> };
    g.__signupOtpMem?.clear();
  });

  it("generates strictly 6-digit codes", () => {
    for (let i = 0; i < 20; i++) {
      expect(generateSixDigitOtp()).toMatch(/^\d{6}$/);
    }
  });

  it("verifies a valid 6-digit code once and consumes it", async () => {
    const created = await createAndSendSignupOtp({
      email: "Test@Example.com",
      password: "Password1",
      username: "testuser",
      displayName: "Test User",
    });
    expect(created).toEqual({ ok: true });
    const text = (sendMock.mock.calls[0]?.[0] as { text: string }).text;
    const code = text.match(/\b(\d{6})\b/)?.[1] ?? "";
    expect(code).toMatch(/^\d{6}$/);

    const ok = await consumeSignupOtp("test@example.com", code);
    expect(ok.ok).toBe(true);
    const replay = await consumeSignupOtp("test@example.com", code);
    expect(replay.ok).toBe(false);
  });

  it("locks out after 5 wrong code attempts", async () => {
    await createAndSendSignupOtp({
      email: "lock@example.com",
      password: "Password1",
      username: "lockuser",
      displayName: "Lock User",
    });
    for (let i = 0; i < 4; i++) {
      const res = await consumeSignupOtp("lock@example.com", "000000");
      expect(res.ok).toBe(false);
    }
    const fifth = await consumeSignupOtp("lock@example.com", "000000");
    expect(fifth.ok).toBe(false);
    if (!fifth.ok) expect(fifth.error).toContain("Too many wrong codes");
  });

  it("enforces 60-second resend cooldown", async () => {
    await createAndSendSignupOtp({
      email: "cool@example.com",
      password: "Password1",
      username: "cooluser",
      displayName: "Cool User",
    });
    const tooSoon = await resendSignupOtp("cool@example.com");
    expect(tooSoon.ok).toBe(false);
    if (!tooSoon.ok) expect(tooSoon.error).toContain("Please wait");
  });
});
