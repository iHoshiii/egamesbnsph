import "server-only";
import { prisma } from "@/lib/prisma";
import { isDisposableEmail } from "@/lib/utils/disposable-email";

export type EmailAuthState = "not_found" | "oauth_only" | "local";

export function checkAuthBotGuard(formData: FormData): {
  blocked?: boolean;
  error?: string;
  captchaToken?: string;
} {
  if (String(formData.get("website") ?? "").trim().length > 0) return { blocked: true };
  const captchaToken = String(
    formData.get("captchaToken") || formData.get("cf-turnstile-response") || "",
  ).trim();
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() && !captchaToken) {
    return { error: "Please complete the verification check and try again." };
  }
  return { captchaToken: captchaToken || undefined };
}

export async function getEmailAuthState(email: string): Promise<EmailAuthState> {
  const existing = await prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: "insensitive" } },
    select: { id: true },
  });
  if (!existing) return "not_found";
  return (await hasLocalPasswordSet(existing.id)) ? "local" : "oauth_only";
}

export async function findRegistrationConflict(
  email: string,
  username: string,
): Promise<string | null> {
  if (isDisposableEmail(email)) {
    return "Disposable or temporary email addresses are not allowed. Please use a real email.";
  }
  const [existingEmail, existingUsername] = await Promise.all([
    prisma.user.findFirst({
      where: { email: { equals: email.trim(), mode: "insensitive" } },
      select: { id: true },
    }),
    prisma.userProfile.findFirst({
      where: { username: { equals: username.trim(), mode: "insensitive" } },
      select: { id: true },
    }),
  ]);
  if (existingEmail) return "This email is already registered. Please log in instead.";
  if (existingUsername) return "This username is already taken. Please choose another one.";
  return null;
}

// Checks Supabase auth.users directly so OAuth-only users know whether they have set a local password
export async function hasLocalPasswordSet(userId: string): Promise<boolean> {
  const rows = await prisma.$queryRaw<{ has_pw: boolean }[]>`
    SELECT (encrypted_password IS NOT NULL AND encrypted_password <> '') AS has_pw
    FROM auth.users
    WHERE id = ${userId}::uuid
    LIMIT 1
  `;
  return Boolean(rows[0]?.has_pw);
}
