import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { applyRememberCookieOptions, REMEMBER_COOKIE } from "./cookie-options";

export async function createClient(config?: { remember?: boolean }) {
  const cookieStore = await cookies();
  const rememberValue =
    config?.remember === undefined
      ? cookieStore.get(REMEMBER_COOKIE)?.value
      : config.remember
        ? "1"
        : "0";

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, applyRememberCookieOptions(options, rememberValue));
            });
          } catch {
            // Called from a Server Component where setting cookies is a no-op.
          }
        },
      },
    },
  );
}
