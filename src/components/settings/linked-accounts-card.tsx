"use client";

import { useEffect, useState } from "react";
import type { UserIdentity } from "@supabase/supabase-js";
import { Link2, Unlink } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type OAuthProvider = "facebook" | "google";

const PROVIDERS: { id: OAuthProvider; label: string; description: string }[] = [
  { id: "facebook", label: "Facebook", description: "Bind your Facebook account to sign in with one click." },
  { id: "google", label: "Google", description: "Bind your Google account to sign in with one click." },
];

export function LinkedAccountsCard({ email }: { email: string }) {
  const [loading, setLoading] = useState(true);
  const [identities, setIdentities] = useState<UserIdentity[]>([]);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void supabase.auth.getUserIdentities().then(({ data }) => {
      if (!active) return;
      setIdentities(data?.identities ?? []);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function refreshIdentities() {
    const supabase = createClient();
    const { data } = await supabase.auth.getUserIdentities();
    setIdentities(data?.identities ?? []);
  }

  async function handleLink(provider: OAuthProvider) {
    if (busyProvider) return;
    setBusyProvider(provider);
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/settings?tab=security")}`;
    const { data, error } = await supabase.auth.linkIdentity({
      provider,
      options: { redirectTo },
    });
    if (error) {
      setBusyProvider(null);
      const hint = error.message.toLowerCase().includes("manual linking")
        ? "Enable Manual Linking in Supabase Authentication Settings first."
        : error.message.toLowerCase().includes("provider")
          ? `Enable the ${provider} provider in Supabase Authentication Providers first.`
          : error.message;
      toast.error(hint);
      return;
    }
    if (data?.url) {
      window.location.assign(data.url);
    } else {
      setBusyProvider(null);
    }
  }

  async function handleUnlink(identity: UserIdentity) {
    if (busyProvider) return;
    if (identities.length <= 1) {
      toast.error("You must keep at least 1 sign-in method linked to your account.");
      return;
    }
    setBusyProvider(identity.provider);
    const supabase = createClient();
    const { error } = await supabase.auth.unlinkIdentity(identity);
    setBusyProvider(null);
    if (error) { toast.error(error.message); return; }
    toast.success(`Unlinked ${identity.provider} account.`);
    await refreshIdentities();
  }

  const hasEmail = identities.some((i) => i.provider === "email");

  return (
    <Card className="rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Link2 className="h-4 w-4 text-cta" />
          Linked Sign-In Accounts
        </CardTitle>
        <CardDescription className="text-xs">
          Bind Facebook or Google to your local account so you can sign in using either method without creating a duplicate account.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/15 p-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-foreground">Email &amp; Password (Local)</p>
            <p className="truncate text-[11px] text-muted-foreground">{email}</p>
          </div>
          <Badge variant={hasEmail ? "default" : "secondary"} className="shrink-0">
            {loading ? "Checking..." : hasEmail ? "Connected" : "Primary"}
          </Badge>
        </div>

        {PROVIDERS.map((p) => {
          const linked = identities.find((i) => i.provider === p.id);
          const linkedDetail =
            (linked?.identity_data?.email as string | undefined) ??
            (linked?.identity_data?.full_name as string | undefined) ??
            p.description;
          const busy = busyProvider === p.id;
          return (
            <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/15 p-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="font-semibold text-foreground">{p.label}</p>
                  <Badge variant={linked ? "default" : "secondary"} className="h-4 px-1.5 text-[10px]">
                    {loading ? "..." : linked ? "Linked" : "Not Linked"}
                  </Badge>
                </div>
                <p className="truncate text-[11px] text-muted-foreground">{linkedDetail}</p>
              </div>
              {linked ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy || identities.length <= 1}
                  onClick={() => handleUnlink(linked)}
                  className="h-8 shrink-0 gap-1.5 text-xs text-destructive"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  {busy ? "Unlinking..." : "Unlink"}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy || loading}
                  onClick={() => handleLink(p.id)}
                  className="h-8 shrink-0 text-xs"
                >
                  {busy ? "Redirecting..." : `Link ${p.label}`}
                </Button>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
