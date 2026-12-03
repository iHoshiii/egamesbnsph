import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getServerMfaStatus(): Promise<{
  hasVerifiedTotp: boolean;
  requiresAal2Challenge: boolean;
}> {
  const supabase = await createClient();
  const [factorsRes, aalRes] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);

  const hasVerifiedTotp = Boolean(
    factorsRes.data?.totp?.some((f) => f.status === "verified"),
  );
  const requiresAal2Challenge =
    aalRes.data?.currentLevel === "aal1" && aalRes.data?.nextLevel === "aal2";

  return { hasVerifiedTotp, requiresAal2Challenge };
}
