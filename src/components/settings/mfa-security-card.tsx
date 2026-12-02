"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MfaEnrollForm } from "./mfa-enroll-form";

interface PendingEnroll {
  factorId: string;
  qrCode: string;
  secret: string;
}

export function MfaSecurityCard({ isPrivileged }: { isPrivileged: boolean }) {
  const [loading, setLoading] = useState(true);
  const [verifiedFactorId, setVerifiedFactorId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingEnroll | null>(null);
  const [code, setCode] = useState("");
  const [confirmDisable, setConfirmDisable] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadFactors = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.auth.mfa.listFactors();
    const verified = data?.totp?.find((f) => f.status === "verified") ?? null;
    setVerifiedFactorId(verified?.id ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void supabase.auth.mfa.listFactors().then(({ data }) => {
      if (!active) return;
      const verified = data?.totp?.find((f) => f.status === "verified") ?? null;
      setVerifiedFactorId(verified?.id ?? null);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function handleStartEnroll() {
    if (busy) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: list } = await supabase.auth.mfa.listFactors();
      // Remove any abandoned unverified TOTP factor before starting a new enrollment
      for (const f of list?.all ?? []) {
        if (f.factor_type === "totp" && f.status !== "verified") {
          await supabase.auth.mfa.unenroll({ factorId: f.id });
        }
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "egamesbnsph Authenticator",
      });
      if (error || !data) throw new Error(error?.message ?? "Could not start 2FA enrollment.");
      setPending({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
      setCode("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "2FA setup failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyEnroll(e: React.FormEvent) {
    e.preventDefault();
    if (!pending || code.trim().length !== 6 || busy) return;
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: pending.factorId,
      code: code.trim(),
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Two-Factor Authentication enabled.");
    setPending(null);
    setCode("");
    await loadFactors();
  }

  async function handleDisable() {
    if (!verifiedFactorId || busy) return;
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.unenroll({ factorId: verifiedFactorId });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Two-Factor Authentication disabled.");
    setConfirmDisable(false);
    await loadFactors();
  }

  return (
    <Card id="security-2fa" className="rounded-2xl">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-cta" />
            Two-Factor Authentication (Authenticator App)
          </CardTitle>
          <div className="flex items-center gap-1.5">
            {isPrivileged && <Badge variant="outline" className="text-[10px]">Recommended for Admin / Midman</Badge>}
            <Badge variant={verifiedFactorId ? "default" : "secondary"}>
              {loading ? "Checking..." : verifiedFactorId ? "Enabled" : "Not Enabled"}
            </Badge>
          </div>
        </div>
        <CardDescription className="text-xs">
          Protect your account with a 6-digit code from Google Authenticator, Authy, or Microsoft Authenticator on every sign-in.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 text-xs">
        {verifiedFactorId ? (
          confirmDisable ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3">
              <span className="font-medium text-destructive">Disable 2FA? Your account will only use password login.</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setConfirmDisable(false)} disabled={busy}>Cancel</Button>
                <Button size="sm" variant="destructive" onClick={handleDisable} disabled={busy}>
                  {busy ? "Disabling..." : "Confirm Disable"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-muted-foreground">Authenticator app 2FA is active on this account.</p>
              <Button size="sm" variant="outline" className="gap-1.5 text-destructive" onClick={() => setConfirmDisable(true)}>
                <ShieldOff className="h-3.5 w-3.5" />Disable 2FA
              </Button>
            </div>
          )
        ) : pending ? (
          <MfaEnrollForm
            qrCode={pending.qrCode}
            secret={pending.secret}
            code={code}
            busy={busy}
            onCodeChange={setCode}
            onSubmit={handleVerifyEnroll}
            onCancel={() => setPending(null)}
          />
        ) : (
          <Button type="button" size="sm" onClick={handleStartEnroll} disabled={busy || loading}>
            {busy ? "Generating QR..." : "Enable 2FA"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
