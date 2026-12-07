"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { findRegistrationConflict } from "@/services/auth-check.service";
import { consumeSignupOtp, resendSignupOtp } from "@/services/signup-otp.service";
import { getRequestIp } from "@/lib/utils/request-ip";
import { getSafeRedirectPath } from "@/lib/utils/redirect";
import { toUserErrorMessage } from "@/lib/utils/user-error";
import type { AuthActionState } from "@/types/auth";

const verifyOtpSchema = z.object({
  email: z.string().trim().email("Invalid email address."),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code sent to your email."),
});

export async function verifySignupOtpAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = verifyOtpSchema.safeParse({
    email: formData.get("email"),
    code: String(formData.get("code") ?? "").replace(/\s+/g, ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid 6-digit code." };

  const cleanEmail = parsed.data.email.toLowerCase();
  const ip = await getRequestIp();
  const [ipRl, emailRl] = await Promise.all([
    checkPersistentRateLimit(`signup-otp:ip:${ip}`, 15, 600_000),
    checkPersistentRateLimit(`signup-otp:${cleanEmail}`, 10, 600_000),
  ]);
  if (!ipRl.allowed || !emailRl.allowed) {
    return { error: "Too many verification attempts. Please wait a few minutes." };
  }

  const verified = await consumeSignupOtp(cleanEmail, parsed.data.code);
  if (!verified.ok) return { error: verified.error };

  const { pending } = verified;
  const conflict = await findRegistrationConflict(pending.email, pending.username);
  if (conflict) return { error: conflict };

  const admin = createAdminClient();
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: pending.email,
    password: pending.password,
    email_confirm: true,
    user_metadata: {
      username: pending.username,
      display_name: pending.displayName,
      registered_via_app: true,
    },
  });
  if (createErr || !created.user) {
    return { error: toUserErrorMessage(createErr, "Could not create your account. Please try again.") };
  }

  // Mint a one-time session token so sign-in succeeds even when Supabase Turnstile is enabled
  const { data: linkData } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: pending.email,
  });
  const tokenHash = linkData?.properties?.hashed_token;
  const safeNext = getSafeRedirectPath(formData.get("next"), "/");

  if (tokenHash) {
    const supabase = await createClient();
    const { error: otpErr } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
    if (!otpErr) redirect(safeNext);
  }

  redirect("/login?confirmed=1");
}

export async function resendSignupOtpAction(email: string): Promise<{ ok?: boolean; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail.includes("@")) return { error: "Invalid email address." };

  const ip = await getRequestIp();
  const [ipRl, emailRl] = await Promise.all([
    checkPersistentRateLimit(`signup-resend:ip:${ip}`, 5, 600_000),
    checkPersistentRateLimit(`signup-resend:${cleanEmail}`, 3, 600_000),
  ]);
  if (!ipRl.allowed || !emailRl.allowed) {
    return { error: "Too many resend requests. Please wait a few minutes." };
  }

  const res = await resendSignupOtp(cleanEmail);
  return res.ok ? { ok: true } : { error: res.error };
}
