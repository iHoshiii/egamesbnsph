"use server";

import { revalidatePath } from "next/cache";
import { createClient as createStatelessClient } from "@supabase/supabase-js";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { hasLocalPasswordSet } from "@/services/auth-check.service";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { isDisposableEmail } from "@/lib/utils/disposable-email";
import { toUserErrorMessage } from "@/lib/utils/user-error";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(6, "New password must be at least 6 characters.").max(128),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "New passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: "New password must be different from your current password.",
    path: ["newPassword"],
  });

const linkLocalPasswordSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address.").max(160),
    newPassword: z.string().min(6, "Password must be at least 6 characters.").max(128),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function getLocalAuthStatusAction() {
  const user = await getCurrentSessionUser();
  if (!user) return { hasLocalPassword: false, email: "" };
  const hasLocalPassword = await hasLocalPasswordSet(user.id);
  return { hasLocalPassword, email: user.email };
}

export async function setLocalPasswordAction(input: {
  email: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Please log in first." };

  const rl = await checkPersistentRateLimit(`pwlink:${user.id}`, 5, 60_000);
  if (!rl.allowed) return { error: "Too many attempts. Please wait a minute." };

  const parsed = linkLocalPasswordSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  if (await hasLocalPasswordSet(user.id)) {
    return { error: "Local password is already linked. Use Change Password below instead." };
  }

  // Lock existing verified emails server-side so only placeholder Facebook accounts can set a new email
  const isPlaceholder = user.email.toLowerCase().endsWith("@egamesbnsph.local");
  const cleanEmail = isPlaceholder ? parsed.data.email.toLowerCase() : user.email.toLowerCase();
  if (isDisposableEmail(cleanEmail)) {
    return { error: "Disposable or temporary email addresses are not allowed. Please use a real email." };
  }
  const conflict = await prisma.user.findFirst({
    where: { email: { equals: cleanEmail, mode: "insensitive" }, id: { not: user.id } },
    select: { id: true },
  });
  if (conflict) {
    return { error: "That email is already linked to another account." };
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.updateUserById(user.id, {
      email: cleanEmail,
      password: parsed.data.newPassword,
      email_confirm: true,
    });
    if (error) {
      return { error: toUserErrorMessage(error, "Could not link local login. Please try again.") };
    }
    if (user.email.toLowerCase() !== cleanEmail) {
      await prisma.user.update({ where: { id: user.id }, data: { email: cleanEmail } });
    }
    revalidatePath("/settings");
    return { ok: true, email: cleanEmail };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not link local login. Please try again.") };
  }
}

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Please log in first." };

  const rl = await checkPersistentRateLimit(`pwchange:${user.id}`, 5, 60_000);
  if (!rl.allowed) return { error: "Too many password change attempts. Wait a minute." };

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid password input." };

  if (!(await hasLocalPasswordSet(user.id))) {
    return { error: "You have not set a local password yet. Click Link Local Login above first." };
  }

  // Verify current password on a stateless client so active AAL2 MFA cookies stay intact
  const verifier = createStatelessClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error: verifyErr } = await verifier.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (verifyErr) return { error: "Current password is incorrect." };

  const supabase = await createClient();
  const { error: updateErr } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });
  if (updateErr) {
    return { error: toUserErrorMessage(updateErr, "Could not update your password. Please try again.") };
  }
  return { ok: true };
}
