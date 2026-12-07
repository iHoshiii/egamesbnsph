import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { RECOVERY_COOKIE, RECOVERY_MAX_AGE, REMEMBER_COOKIE, REMEMBER_MAX_AGE } from "@/lib/supabase/cookie-options";
import { createClient } from "@/lib/supabase/server";
import { getSafeRedirectPath } from "@/lib/utils/redirect";

const NEW_USER_WINDOW_MS = 60_000;

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const mode = searchParams.get("mode") ?? "login";
  const next = getSafeRedirectPath(searchParams.get("next"), "/");
  const forwardedHost = request.headers.get("x-forwarded-host");
  const base =
    process.env.NODE_ENV === "production" && forwardedHost
      ? `https://${forwardedHost}`
      : origin;

  // Handle OAuth provider cancellation or manual-linking conflict errors returned in query params
  const oauthErr = searchParams.get("error_description") || searchParams.get("error");
  if (!code) {
    if (mode === "link") {
      const codeParam = oauthErr?.toLowerCase().includes("already") ? "already_linked" : "link_failed";
      return NextResponse.redirect(`${base}/settings?tab=security&link_error=${codeParam}`);
    }
    const target = mode === "register" ? "/register" : "/login";
    return NextResponse.redirect(`${base}${target}?error=auth_callback_failed`);
  }

  const remember = searchParams.get("remember") !== "0";
  const supabase = await createClient({ remember });
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    if (mode === "link") {
      return NextResponse.redirect(`${base}/settings?tab=security&link_error=link_failed`);
    }
    const target = mode === "register" ? "/register" : "/login";
    return NextResponse.redirect(`${base}${target}?error=auth_callback_failed`);
  }

  const user = data.user;
  if (mode === "link") {
    return NextResponse.redirect(`${base}/settings?tab=security&linked=1`);
  }

  const createdMs = Date.parse(user.created_at);
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const isNewlyCreated =
    meta.registered_via_app !== true &&
    Number.isFinite(createdMs) &&
    Date.now() - createdMs < NEW_USER_WINDOW_MS;

  // Block unregistered Google/Facebook users from bypassing Sign Up via Log in
  if (mode === "login" && isNewlyCreated) {
    await supabase.auth.signOut();
    const admin = createAdminClient();
    await prisma.user.deleteMany({ where: { id: user.id } }).catch(() => {});
    await admin.auth.admin.deleteUser(user.id).catch(() => {});
    return NextResponse.redirect(`${base}/login?error=account_not_registered`);
  }

  // Block already-registered Google/Facebook users from registering a duplicate account
  if (mode === "register" && !isNewlyCreated) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${base}/register?error=account_already_registered`);
  }

  if (mode === "register" && isNewlyCreated) {
    const admin = createAdminClient();
    await admin.auth.admin
      .updateUserById(user.id, { user_metadata: { ...meta, registered_via_app: true } })
      .catch(() => {});
  }

  const profile = await prisma.userProfile.findUnique({
    where: { userId: user.id },
    select: { status: true },
  });
  if (profile?.status === "SUSPENDED" || profile?.status === "BANNED") {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${base}/login?error=account_suspended`);
  }

  if (mode === "recovery") {
    (await cookies()).set(RECOVERY_COOKIE, "1", {
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: RECOVERY_MAX_AGE,
    });
  } else if (mode !== "link") {
    (await cookies()).set(REMEMBER_COOKIE, remember ? "1" : "0", {
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      ...(remember ? { maxAge: REMEMBER_MAX_AGE } : {}),
    });
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === "aal1" && aal?.nextLevel === "aal2") {
    return NextResponse.redirect(`${base}/auth/mfa?next=${encodeURIComponent(next)}`);
  }
  return NextResponse.redirect(`${base}${next}`);
}
