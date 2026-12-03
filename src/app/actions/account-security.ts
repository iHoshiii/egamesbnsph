"use server";

import { createClient as createStatelessClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { toUserErrorMessage } from "@/lib/utils/user-error";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(8, "New password must be at least 8 characters.").max(128),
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

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };

  const rl = await checkPersistentRateLimit(`pwchange:${user.id}`, 5, 60_000);
  if (!rl.allowed) return { error: "Too many password change attempts. Wait a minute." };

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid password input." };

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
