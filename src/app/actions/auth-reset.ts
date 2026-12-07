"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { RECOVERY_COOKIE } from "@/lib/supabase/cookie-options";
import { createClient } from "@/lib/supabase/server";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validations/auth";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { getRequestIp } from "@/lib/utils/request-ip";
import { getSiteUrl } from "@/lib/utils/site-url";
import { toUserErrorMessage } from "@/lib/utils/user-error";
import { checkAuthBotGuard } from "@/services/auth-check.service";
import { isBrevoConfigured } from "@/lib/email/brevo";
import { verifyTurnstileServerToken } from "@/lib/utils/turnstile-verify";
import { sendPasswordResetEmail } from "@/services/auth-email.service";
import type { AuthActionState } from "@/types/auth";

const GENERIC_RESET_SUCCESS = "If an account exists for that email, a password reset link has been sent.";

export async function requestPasswordResetAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const guard = checkAuthBotGuard(formData);
  // Silently mimic success on honeypot hit without spending email quota
  if (guard.blocked) return { success: GENERIC_RESET_SUCCESS };
  if (guard.error) return { error: guard.error };

  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid email address." };

  const ip = await getRequestIp();
  const [ipRl, emailRl] = await Promise.all([
    checkPersistentRateLimit(`reset:ip:${ip}`, 5, 600_000),
    checkPersistentRateLimit(`reset:${parsed.data.email.toLowerCase()}`, 3, 600_000),
  ]);
  if (!ipRl.allowed || !emailRl.allowed) {
    return { error: "Too many reset requests. Please try again later." };
  }

  const siteUrl = getSiteUrl();
  if (isBrevoConfigured()) {
    const captchaOk = await verifyTurnstileServerToken(guard.captchaToken, ip);
    if (!captchaOk) return { error: "Verification check expired or failed. Please try again." };
    const sent = await sendPasswordResetEmail({ email: parsed.data.email, siteUrl });
    if (!sent.ok) return { error: sent.error };
    return { success: GENERIC_RESET_SUCCESS };
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/callback?mode=recovery&next=${encodeURIComponent("/reset-password")}`,
    ...(guard.captchaToken ? { captchaToken: guard.captchaToken } : {}),
  });
  return { success: GENERIC_RESET_SUCCESS };
}

export async function completePasswordResetAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const cookieStore = await cookies();
  // Block direct /reset-password visits from normal logged-in sessions without an email recovery link
  if (cookieStore.get(RECOVERY_COOKIE)?.value !== "1") {
    return { error: "Your password reset link has expired. Please request a new one." };
  }

  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid password." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Your password reset link has expired. Please request a new one." };
  }

  const rl = await checkPersistentRateLimit(`pwreset-complete:${user.id}`, 5, 60_000);
  if (!rl.allowed) return { error: "Too many attempts. Please wait a minute." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { error: toUserErrorMessage(error, "Could not update your password. Please try again.") };
  }

  cookieStore.delete(RECOVERY_COOKIE);
  await supabase.auth.signOut();
  redirect("/login?reset=1");
}
