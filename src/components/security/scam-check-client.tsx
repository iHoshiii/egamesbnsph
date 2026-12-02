"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Search } from "lucide-react";
import { toast } from "sonner";
import { searchScamBlacklistAction } from "@/app/actions/security";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface SearchResult {
  blacklistMatches: { id: string; valueType: string; displayValue: string; reason: string; createdAt: string }[];
  bannedUsers: { username: string; displayName: string; status: string; updatedAt: string }[];
}

export function ScamCheckClient() {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim().length < 3 || busy) return;
    setBusy(true);
    const res = await searchScamBlacklistAction(query.trim());
    setBusy(false);
    if ("error" in res && typeof res.error === "string") {
      toast.error(res.error);
      return;
    }
    setResult(res as SearchResult);
  }

  const totalMatches = result ? result.blacklistMatches.length + result.bannedUsers.length : 0;

  return (
    <div className="space-y-6">
      <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Game ID, GCash/Maya number, Facebook link, or @username..."
            className="pl-9"
            required
          />
        </div>
        <Button type="submit" disabled={busy || query.trim().length < 3}>
          {busy ? "Checking..." : "Check Now"}
        </Button>
      </form>

      {result && (
        totalMatches === 0 ? (
          <Card className="border-emerald-500/30 bg-emerald-500/5">
            <CardContent className="flex items-center gap-3 py-5 text-sm">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
              <div>
                <p className="font-semibold text-foreground">No blacklist records found.</p>
                <p className="text-xs text-muted-foreground">
                  Always use a verified midman on the platform even when no prior record exists.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-semibold text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Found {totalMatches} flagged scam or banned record(s). Do not trade directly!
            </div>

            {result.blacklistMatches.map((m) => (
              <Card key={m.id} className="border-destructive/30">
                <CardContent className="space-y-1 py-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="destructive">{m.valueType.replace("_", " ")}</Badge>
                    <span className="font-semibold text-foreground">{m.displayValue}</span>
                  </div>
                  <p className="text-muted-foreground">{m.reason}</p>
                </CardContent>
              </Card>
            ))}

            {result.bannedUsers.map((u) => (
              <Card key={u.username} className="border-destructive/30">
                <CardContent className="flex items-center justify-between gap-2 py-3 text-xs">
                  <div>
                    <span className="font-semibold text-foreground">{u.displayName}</span>
                    <span className="ml-1.5 text-muted-foreground">@{u.username}</span>
                  </div>
                  <Badge variant="destructive">BANNED ACCOUNT</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      )}
    </div>
  );
}
