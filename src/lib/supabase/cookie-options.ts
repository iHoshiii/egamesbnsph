import type { CookieOptions } from "@supabase/ssr";

export const REMEMBER_COOKIE = "eg_remember";
export const REMEMBER_MAX_AGE = 60 * 60 * 24 * 365;
export const RECOVERY_COOKIE = "eg_pw_recovery";
export const RECOVERY_MAX_AGE = 60 * 15;

// Converts Supabase auth cookies into browser session cookies when Remember Me is unchecked
export function applyRememberCookieOptions(
  options: CookieOptions | undefined,
  rememberValue: string | undefined,
): CookieOptions | undefined {
  if (!options || rememberValue !== "0") return options;
  // Preserve explicit cookie deletion (maxAge <= 0) during sign-out
  if (typeof options.maxAge === "number" && options.maxAge <= 0) return options;
  const sessionOptions: CookieOptions = { ...options };
  delete sessionOptions.maxAge;
  delete sessionOptions.expires;
  return sessionOptions;
}
