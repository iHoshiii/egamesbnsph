"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { forgotPasswordSchema, loginSchema, registerSchema } from "@/lib/validations/auth";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { getRequestIp } from "@/lib/utils/request-ip";
import { getSafeRedirectPath } from "@/lib/utils/redirect";

import type { AuthActionState } from "@/types/auth";
export type { AuthActionState };

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials." };
  }

  const ip = await getRequestIp();
  const [ipRl, emailRl] = await Promise.all([
    checkPersistentRateLimit(`signin:ip:${ip}`, 20, 60_000),
    checkPersistentRateLimit(`signin:${parsed.data.email.toLowerCase()}`, 10, 60_000),
  ]);
  if (!ipRl.allowed || !emailRl.allowed) {
    return { error: "Too many sign-in attempts. Please wait a minute and try again." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  if (data.user) {
    const profile = await prisma.userProfile.findUnique({ where: { userId: data.user.id }, select: { status: true } });
    if (profile?.status === "SUSPENDED" || profile?.status === "BANNED") {
      await supabase.auth.signOut();
      return { error: `This account has been ${profile.status.toLowerCase()}. Contact support for assistance.` };
    }
  }

  const safeNext = getSafeRedirectPath(formData.get("next"), "/dashboard");
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === "aal1" && aal?.nextLevel === "aal2") {
    redirect(`/auth/mfa?next=${encodeURIComponent(safeNext)}`);
  }
  redirect(safeNext);
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    email: formData.get("email"),
    username: formData.get("username"),
    displayName: formData.get("displayName"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const ip = await getRequestIp();
  const [ipRl, emailRl] = await Promise.all([
    checkPersistentRateLimit(`signup:ip:${ip}`, 10, 60_000),
    checkPersistentRateLimit(`signup:${parsed.data.email.toLowerCase()}`, 5, 60_000),
  ]);
  if (!ipRl.allowed || !emailRl.allowed) {
    return { error: "Too many registration attempts. Please wait a minute." };
  }

  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
      data: {
        username: parsed.data.username,
        display_name: parsed.data.displayName,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return {
    success:
      "Account created! Please check your email to confirm your address before signing in.",
  };
}

export async function requestPasswordResetAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid email address." };
  }

  const ip = await getRequestIp();
  const [ipRl, emailRl] = await Promise.all([
    checkPersistentRateLimit(`reset:ip:${ip}`, 5, 60_000),
    checkPersistentRateLimit(`reset:${parsed.data.email.toLowerCase()}`, 3, 60_000),
  ]);
  if (!ipRl.allowed || !emailRl.allowed) {
    return { error: "Too many reset requests. Please wait a minute." };
  }

  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/callback?next=/dashboard`,
  });

  // Always return a generic message to avoid revealing registered emails
  return {
    success: "If an account exists for that email, a password reset link has been sent.",
  };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
