"use client";

import type { UserIdentity } from "@supabase/supabase-js";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type OAuthProvider = "facebook" | "google";

interface LinkedProviderRowProps {
  id: OAuthProvider;
  label: string;
  description: string;
  linked: UserIdentity | undefined;
  loading: boolean;
  busy: boolean;
  canUnlink: boolean;
  onLink: (provider: OAuthProvider) => void;
  onUnlink: (identity: UserIdentity) => void;
}

export function LinkedProviderRow({
  id,
  label,
  description,
  linked,
  loading,
  busy,
  canUnlink,
  onLink,
  onUnlink,
}: LinkedProviderRowProps) {
  const detail =
    (linked?.identity_data?.email as string | undefined) ??
    (linked?.identity_data?.full_name as string | undefined) ??
    description;

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/15 p-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="font-semibold text-foreground">{label}</p>
          <Badge variant={linked ? "default" : "secondary"} className="h-4 px-1.5 text-[10px]">
            {loading ? "..." : linked ? "Linked" : "Not Linked"}
          </Badge>
        </div>
        <p className="truncate text-[11px] text-muted-foreground">{detail}</p>
      </div>
      {linked ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy || !canUnlink}
          onClick={() => onUnlink(linked)}
          className="h-8 shrink-0 text-xs text-destructive"
        >
          {busy ? "Unlinking..." : "Unlink"}
        </Button>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy || loading}
          onClick={() => onLink(id)}
          className="h-8 shrink-0 text-xs"
        >
          {busy ? "Redirecting..." : `Link ${label}`}
        </Button>
      )}
    </div>
  );
}
