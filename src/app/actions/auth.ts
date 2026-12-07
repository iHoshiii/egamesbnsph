"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { REMEMBER_COOKIE, REMEMBER_MAX_AGE } from "@/lib/supabase/cookie-options";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { getRequestIp } from "@/lib/utils/request-ip";
import { getSafeRedirectPath } from "@/lib/utils/redirect";
import { getSiteUrl } from "@/lib/utils/site-url";
import { toUserErrorMessage } from "@/lib/utils/user-error";
import { checkAuthBotGuard, findRegistrationConflict, getEmailAuthState } from "@/services/auth-check.service";
import { isBrevoConfigured } from "@/lib/email/brevo";
import { verifyTurnstileServerToken } from "@/lib/utils/turnstile-verify";
import { createAndSendSignupOtp } from "@/services/signup-otp.service";

import type { AuthActionState } from "@/types/auth";
export type { AuthActionState };

export async function signInAction(_prevState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const guard = checkAuthBotGuard(formData);
  if (guard.blocked) return { error: "Request could not be processed. Please try again." };
  if (guard.error) return { error: guard.error };

  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid credentials." };

  const ip = await getRequestIp();
  const [ipRl, emailRl] = await Promise.all([
    checkPersistentRateLimit(`signin:ip:${ip}`, 20, 60_000),
    checkPersistentRateLimit(`signin:${parsed.data.email.toLowerCase()}`, 10, 60_000),
  ]);
  if (!ipRl.allowed || !emailRl.allowed) {
    return { error: "Too many sign-in attempts. Please wait a minute and try again." };
  }

  const remember = formData.get("rememberMe") === "on";
  const supabase = await createClient({ remember });
  const { data, error } = await supabase.auth.signInWithPassword({
    ...parsed.data,
    options: guard.captchaToken ? { captchaToken: guard.captchaToken } : undefined,
  });
  if (error) {
    const msg = error.message.toLowerCase();
    // Keep specific messages for unconfirmed email and captcha failures
    if (msg.includes("email not confirmed") || msg.includes("captcha")) {
      return { error: toUserErrorMessage(error, "Invalid email or password.") };
    }
    if ((await getEmailAuthState(parsed.data.email)) === "oauth_only") {
      return {
        error: "This account uses Google or Facebook log in. Log in with that button, or link a local password in Settings.",
      };
    }
    return { error: "Invalid email or password." };
  }

  const cookieStore = await cookies();
  cookieStore.set(REMEMBER_COOKIE, remember ? "1" : "0", {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    ...(remember ? { maxAge: REMEMBER_MAX_AGE } : {}),
  });

  if (data.user) {
    const profile = await prisma.userProfile.findUnique({ where: { userId: data.user.id }, select: { status: true } });
    if (profile?.status === "SUSPENDED" || profile?.status === "BANNED") {
      await supabase.auth.signOut();
      return { error: `This account has been ${profile.status.toLowerCase()}. Contact support for assistance.` };
    }
  }

  const safeNext = getSafeRedirectPath(formData.get("next"), "/");
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === "aal1" && aal?.nextLevel === "aal2") {
    redirect(`/auth/mfa?next=${encodeURIComponent(safeNext)}`);
  }
  redirect(safeNext);
}

export async function signUpAction(_prevState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const guard = checkAuthBotGuard(formData);
  if (guard.blocked) return { error: "Request could not be processed. Please try again." };
  if (guard.error) return { error: guard.error };

  const parsed = registerSchema.safeParse({
    email: formData.get("email"),
    username: formData.get("username"),
    displayName: formData.get("displayName"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const ip = await getRequestIp();
  const [burstRl, dailyRl, emailRl] = await Promise.all([
    checkPersistentRateLimit(`signup:ip:10m:${ip}`, 3, 600_000),
    checkPersistentRateLimit(`signup:ip:24h:${ip}`, 5, 86_400_000),
    checkPersistentRateLimit(`signup:${parsed.data.email.toLowerCase()}`, 3, 600_000),
  ]);
  if (!burstRl.allowed || !dailyRl.allowed || !emailRl.allowed) {
    return { error: "Too many registration attempts. Please try again later." };
  }

  const conflict = await findRegistrationConflict(parsed.data.email, parsed.data.username);
  if (conflict) return { error: conflict };

  if (isBrevoConfigured()) {
    const captchaOk = await verifyTurnstileServerToken(guard.captchaToken, ip);
    if (!captchaOk) return { error: "Verification check expired or failed. Please try again." };
    const sent = await createAndSendSignupOtp({
      email: parsed.data.email,
      password: parsed.data.password,
      username: parsed.data.username,
      displayName: parsed.data.displayName,
    });
    if (!sent.ok) return { error: sent.error };
    return {
      pendingEmail: parsed.data.email.trim().toLowerCase(),
      success: "We sent a 6-digit verification code to your email.",
    };
  }

  const siteUrl = getSiteUrl();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
      data: { username: parsed.data.username, display_name: parsed.data.displayName, registered_via_app: true },
      ...(guard.captchaToken ? { captchaToken: guard.captchaToken } : {}),
    },
  });
  if (error) return { error: toUserErrorMessage(error, "Could not create your account. Please try again.") };
  if (data.session) redirect("/");

  return { success: "Account created! Please check your email to confirm your address before logging in." };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete(REMEMBER_COOKIE);
  redirect("/");
}
