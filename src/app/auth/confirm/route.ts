import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { getSafeRedirectPath } from "@/lib/utils/redirect";

const ALLOWED_TYPES = new Set<EmailOtpType>(["signup", "recovery", "email", "magiclink"]);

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
    return NextResponse.redirect(`${base}/reset-password`);
  }

  const next = getSafeRedirectPath(searchParams.get("next"), "/");
  return NextResponse.redirect(`${base}${next}`);
}
