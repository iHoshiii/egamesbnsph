"use client";

import { useEffect, useState } from "react";
import type { UserIdentity } from "@supabase/supabase-js";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { getLocalAuthStatusAction } from "@/app/actions/account-security";
import { toUserErrorMessage } from "@/lib/utils/user-error";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LinkLocalPasswordDialog } from "./link-local-password-dialog";
import { LinkedProviderRow, type OAuthProvider } from "./linked-provider-row";

const PROVIDERS: { id: OAuthProvider; label: string; description: string }[] = [
  { id: "google", label: "Google", description: "Bind your Google account to log in with one click." },
  { id: "facebook", label: "Facebook", description: "Bind your Facebook account to log in with one click." },
];

export function LinkedAccountsCard({ email }: { email: string }) {
  const [loading, setLoading] = useState(true);
  const [identities, setIdentities] = useState<UserIdentity[]>([]);
  const [hasLocalPassword, setHasLocalPassword] = useState(false);
  const [activeEmail, setActiveEmail] = useState(email);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void Promise.all([supabase.auth.getUserIdentities(), getLocalAuthStatusAction()]).then(
      ([idRes, localRes]) => {
        if (!active) return;
        setIdentities(idRes.data?.identities ?? []);
        setHasLocalPassword(localRes.hasLocalPassword);
        if (localRes.email) setActiveEmail(localRes.email);
        setLoading(false);
      },
    );
    const params = new URLSearchParams(window.location.search);
    if (params.get("linked") === "1") {
      toast.success("Account linked! You can now log in using that method too.");
    } else if (params.get("link_error") === "already_linked") {
      toast.error("That social account is already linked to another user.");
    } else if (params.get("link_error")) {
      toast.error("Could not link that account. Please try again.");
    }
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
    const redirectTo = `${window.location.origin}/auth/callback?mode=link&next=${encodeURIComponent("/settings?tab=security")}`;
    const { data, error } = await supabase.auth.linkIdentity({
      provider,
      options: {
        redirectTo,
        ...(provider === "facebook" ? { scopes: "email,public_profile" } : {}),
      },
    });
    if (error) {
      setBusyProvider(null);
      const hint = error.message.toLowerCase().includes("manual linking")
        ? "Enable Manual Linking in Supabase Authentication Settings first."
        : toUserErrorMessage(error, `Could not link ${provider}. Please try again.`);
      toast.error(hint);
      return;
    }
    if (data?.url) window.location.assign(data.url);
    else setBusyProvider(null);
  }

  async function handleUnlink(identity: UserIdentity) {
    if (busyProvider) return;
    const totalMethods = identities.filter((i) => i.provider !== "email").length + (hasLocalPassword ? 1 : 0);
    if (totalMethods <= 1) {
      toast.error("You must keep at least 1 login method linked to your account.");
      return;
    }
    setBusyProvider(identity.provider);
    const supabase = createClient();
    const { error } = await supabase.auth.unlinkIdentity(identity);
    setBusyProvider(null);
    if (error) { toast.error(toUserErrorMessage(error, "Could not unlink account.")); return; }
    toast.success(`Unlinked ${identity.provider} account.`);
    await refreshIdentities();
  }

  const totalMethods = identities.filter((i) => i.provider !== "email").length + (hasLocalPassword ? 1 : 0);

  return (
    <Card className="rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Linked Login Accounts</CardTitle>
        <CardDescription className="text-xs">
          Bind Google, Facebook, or a Local password to use the same account with any login method.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/15 p-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="font-semibold text-foreground">Email &amp; Password (Local)</p>
              <Badge variant={hasLocalPassword ? "default" : "secondary"} className="h-4 px-1.5 text-[10px]">
                {loading ? "..." : hasLocalPassword ? "Linked" : "Not Linked"}
              </Badge>
            </div>
            <p className="truncate text-[11px] text-muted-foreground">
              {activeEmail.endsWith("@egamesbnsph.local") ? "No email set yet" : activeEmail}
            </p>
          </div>
          {!loading && !hasLocalPassword && (
            <LinkLocalPasswordDialog
              currentEmail={activeEmail}
              onLinked={(nextEmail) => {
                setHasLocalPassword(true);
                setActiveEmail(nextEmail);
              }}
            />
          )}
        </div>

        {PROVIDERS.map((p) => (
          <LinkedProviderRow
            key={p.id}
            id={p.id}
            label={p.label}
            description={p.description}
            linked={identities.find((i) => i.provider === p.id)}
            loading={loading}
            busy={busyProvider === p.id}
            canUnlink={totalMethods > 1}
            onLink={handleLink}
            onUnlink={handleUnlink}
          />
        ))}
      </CardContent>
    </Card>
  );
}
