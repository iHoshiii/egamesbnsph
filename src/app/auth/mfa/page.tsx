import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSafeRedirectPath } from "@/lib/utils/redirect";
import { MfaVerifyForm } from "@/components/auth/mfa-verify-form";

async function MfaContent({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const safeNext = getSafeRedirectPath(sp.next ?? null, "/dashboard");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(safeNext)}`);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <MfaVerifyForm nextPath={safeNext} />
    </div>
  );
}

export default function MfaPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-16"><div className="h-64 animate-pulse rounded-2xl bg-muted" /></div>}>
      <MfaContent searchParams={searchParams} />
    </Suspense>
  );
}
