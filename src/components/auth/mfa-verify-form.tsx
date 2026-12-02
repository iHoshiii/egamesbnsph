"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { signOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function MfaVerifyForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.mfa.listFactors().then(({ data }) => {
      const verified = data?.totp?.find((f) => f.status === "verified");
      if (!verified) {
        router.replace(nextPath);
        return;
      }
      setFactorId(verified.id);
    });
  }, [nextPath, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!factorId || code.length !== 6 || busy) return;
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      setCode("");
      return;
    }
    toast.success("2FA verified.");
    router.replace(nextPath);
    router.refresh();
  }

  return (
    <Card className="mx-auto max-w-md rounded-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ShieldCheck className="h-5 w-5 text-cta" />
          Two-Factor Verification
        </CardTitle>
        <CardDescription className="text-xs">
          Enter the 6-digit code from your Authenticator app to continue.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="000000"
            className="h-11 text-center font-mono text-lg tracking-[0.35em]"
            required
          />
          <Button type="submit" className="w-full" disabled={busy || !factorId || code.length !== 6}>
            {busy ? "Verifying..." : "Verify Code"}
          </Button>
        </form>
        <form action={signOutAction}>
          <Button type="submit" variant="ghost" size="sm" className="w-full text-xs text-muted-foreground">
            Sign out and use another account
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
