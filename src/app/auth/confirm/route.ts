import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { RECOVERY_COOKIE, RECOVERY_MAX_AGE } from "@/lib/supabase/cookie-options";
import { createClient } from "@/lib/supabase/server";
import { getSafeRedirectPath } from "@/lib/utils/redirect";

const ALLOWED_TYPES = new Set<EmailOtpType>(["signup", "recovery", "email"]);

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash")?.trim() ?? "";
  const rawType = searchParams.get("type")?.trim() ?? "";
  const forwardedHost = request.headers.get("x-forwarded-host");
  const base =
    process.env.NODE_ENV === "production" && forwardedHost
      ? `https://${forwardedHost}`
      : origin;

  if (!tokenHash || !ALLOWED_TYPES.has(rawType as EmailOtpType)) {
    return NextResponse.redirect(`${base}/login?error=invalid_or_expired_link`);
  }

  const type = rawType as EmailOtpType;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error || !data.user) {
    return NextResponse.redirect(`${base}/login?error=invalid_or_expired_link`);
  }

  const profile = await prisma.userProfile.findUnique({
    where: { userId: data.user.id },
    select: { status: true },
  });
  if (profile?.status === "SUSPENDED" || profile?.status === "BANNED") {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${base}/login?error=account_suspended`);
  }

  if (type === "recovery") {
    (await cookies()).set(RECOVERY_COOKIE, "1", {
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: RECOVERY_MAX_AGE,
    });
    return NextResponse.redirect(`${base}/reset-password`);
  }

  const next = getSafeRedirectPath(searchParams.get("next"), "/");
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === "aal1" && aal?.nextLevel === "aal2") {
    return NextResponse.redirect(`${base}/auth/mfa?next=${encodeURIComponent(next)}`);
  }
  return NextResponse.redirect(`${base}${next}`);
}
