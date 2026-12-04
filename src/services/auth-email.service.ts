import "server-only";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildConfirmSignupEmail, buildResetPasswordEmail } from "@/lib/email/auth-templates";
import { sendBrevoEmail } from "@/lib/email/brevo";
import { toUserErrorMessage } from "@/lib/utils/user-error";

export async function sendSignupConfirmationEmail(input: {
  email: string;
  password: string;
  username: string;
  displayName: string;
  siteUrl: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({
    type: "signup",
    email: input.email,
    password: input.password,
    options: {
      data: {
        username: input.username,
        display_name: input.displayName,
        registered_via_app: true,
      },
    },
  });

  if (error || !data?.properties?.hashed_token || !data.user) {
    return { ok: false, error: toUserErrorMessage(error, "Could not create your account. Please try again.") };
  }

  const base = input.siteUrl.replace(/\/$/, "");
  const confirmUrl = `${base}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=signup`;
  const template = buildConfirmSignupEmail({ displayName: input.displayName, confirmUrl });
  const sent = await sendBrevoEmail({ to: input.email, ...template });

  if (!sent.ok) {
    // Roll back the unconfirmed user so retrying does not hit an email conflict
    await prisma.user.deleteMany({ where: { id: data.user.id } }).catch(() => {});
    await admin.auth.admin.deleteUser(data.user.id).catch(() => {});
    return { ok: false, error: sent.error };
  }

  return { ok: true };
}

export async function sendPasswordResetEmail(input: {
  email: string;
  siteUrl: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const existing = await prisma.user.findFirst({
    where: { email: { equals: input.email.trim(), mode: "insensitive" } },
    select: { email: true },
  });
  if (!existing) return { ok: true };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email: existing.email,
  });
  if (error || !data?.properties?.hashed_token) {
    console.error("[AuthEmail] generateLink recovery failed:", error?.message);
    return { ok: false, error: "Could not send a password reset email right now. Please try again." };
  }

  const base = input.siteUrl.replace(/\/$/, "");
  const resetUrl = `${base}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery&next=${encodeURIComponent("/reset-password")}`;
  const template = buildResetPasswordEmail({ resetUrl });
  return sendBrevoEmail({ to: existing.email, ...template });
}
