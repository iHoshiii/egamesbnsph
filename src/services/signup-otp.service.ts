import crypto from "crypto";
import { getRedisClient } from "@/lib/redis";
import { buildSignupOtpEmail } from "@/lib/email/auth-templates";
import { sendBrevoEmail } from "@/lib/email/brevo";
import { decryptSecret, encryptSecret } from "@/lib/utils/otp-crypto";

const OTP_TTL_SECONDS = 600;
const RESEND_COOLDOWN_MS = 60_000;
const MAX_OTP_ATTEMPTS = 5;

export interface PendingSignupRecord {
  email: string;
  passwordEnc: string;
  username: string;
  displayName: string;
  codeHash: string;
  attempts: number;
  sentAt: number;
}

export interface VerifiedSignupPayload {
  email: string;
  password: string;
  username: string;
  displayName: string;
}

const g = globalThis as unknown as { __signupOtpMem?: Map<string, { data: PendingSignupRecord; exp: number }> };
const memStore = (g.__signupOtpMem ??= new Map());

function otpKey(email: string): string {
  return `eg:signup-otp:${email.trim().toLowerCase()}`;
}

export function generateSixDigitOtp(): string {
  return crypto.randomInt(100_000, 1_000_000).toString();
}

export function hashSignupOtp(email: string, code: string): string {
  return crypto.createHash("sha256").update(`${email.trim().toLowerCase()}:${code.trim()}`).digest("hex");
}

function hashesMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

async function savePending(email: string, record: PendingSignupRecord): Promise<void> {
  const key = otpKey(email);
  const redis = getRedisClient();
  if (redis) { await redis.set(key, record, { ex: OTP_TTL_SECONDS }); return; }
  memStore.set(key, { data: record, exp: Date.now() + OTP_TTL_SECONDS * 1000 });
}

async function readPending(email: string): Promise<PendingSignupRecord | null> {
  const key = otpKey(email);
  const redis = getRedisClient();
  if (redis) return (await redis.get<PendingSignupRecord>(key)) ?? null;
  const entry = memStore.get(key);
  if (!entry) return null;
  if (Date.now() > entry.exp) { memStore.delete(key); return null; }
  return entry.data;
}

async function deletePending(email: string): Promise<void> {
  const key = otpKey(email);
  const redis = getRedisClient();
  if (redis) { await redis.del(key); return; }
  memStore.delete(key);
}

export async function createAndSendSignupOtp(input: {
  email: string;
  password: string;
  username: string;
  displayName: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const code = generateSixDigitOtp();
  const record: PendingSignupRecord = {
    email: input.email.trim().toLowerCase(),
    passwordEnc: encryptSecret(input.password),
    username: input.username.trim(),
    displayName: input.displayName.trim(),
    codeHash: hashSignupOtp(input.email, code),
    attempts: 0,
    sentAt: Date.now(),
  };
  await savePending(record.email, record);
  const sent = await sendBrevoEmail({ to: record.email, ...buildSignupOtpEmail({ displayName: record.displayName, code }) });
  if (!sent.ok) { await deletePending(record.email); return { ok: false, error: sent.error }; }
  return { ok: true };
}

export async function resendSignupOtp(email: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const pending = await readPending(email);
  if (!pending) return { ok: false, error: "Your verification session expired. Please fill out the registration form again." };
  const waitMs = RESEND_COOLDOWN_MS - (Date.now() - pending.sentAt);
  if (waitMs > 0) return { ok: false, error: `Please wait ${Math.ceil(waitMs / 1000)}s before requesting a new code.` };

  const code = generateSixDigitOtp();
  await savePending(pending.email, { ...pending, codeHash: hashSignupOtp(pending.email, code), attempts: 0, sentAt: Date.now() });
  const sent = await sendBrevoEmail({ to: pending.email, ...buildSignupOtpEmail({ displayName: pending.displayName, code }) });
  return sent.ok ? { ok: true } : { ok: false, error: sent.error };
}

export async function consumeSignupOtp(
  email: string,
  code: string,
): Promise<{ ok: true; pending: VerifiedSignupPayload } | { ok: false; error: string }> {
  const pending = await readPending(email);
  if (!pending) return { ok: false, error: "Code expired or not found. Please request a new code." };
  if (pending.attempts >= MAX_OTP_ATTEMPTS) {
    await deletePending(email);
    return { ok: false, error: "Too many wrong codes. Please request a new code." };
  }
  if (!hashesMatch(hashSignupOtp(email, code), pending.codeHash)) {
    const nextAttempts = pending.attempts + 1;
    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      await deletePending(email);
      return { ok: false, error: "Too many wrong codes. Please request a new code." };
    }
    await savePending(email, { ...pending, attempts: nextAttempts });
    return { ok: false, error: "Invalid 6-digit code. Please check your email and try again." };
  }
  await deletePending(email);
  return {
    ok: true,
    pending: { email: pending.email, password: decryptSecret(pending.passwordEnc), username: pending.username, displayName: pending.displayName },
  };
}
