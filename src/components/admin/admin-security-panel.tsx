"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Trash2, Wrench } from "lucide-react";
import { toast } from "sonner";
import {
  addBlacklistEntryAction,
  removeBlacklistEntryAction,
  runAdminMaintenanceAction,
} from "@/app/actions/security";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ListPagination, paginateList } from "@/components/ui/list-pagination";

const BLACKLIST_PAGE_SIZE = 20;

export interface BlacklistRow {
  id: string;
  valueType: string;
  displayValue: string;
  reason: string;
  createdAt: string;
}

export function AdminSecurityPanel({ entries }: { entries: BlacklistRow[] }) {
  const router = useRouter();
  const [valueType, setValueType] = useState<"GAME_ID" | "GCASH_NUMBER" | "FACEBOOK_URL" | "USERNAME">("GCASH_NUMBER");
  const [displayValue, setDisplayValue] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [maintBusy, setMaintBusy] = useState(false);
  const [page, setPage] = useState(1);
  const paged = paginateList(entries, page, BLACKLIST_PAGE_SIZE);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!displayValue.trim() || !reason.trim() || busy) return;
    setBusy(true);
    const res = await addBlacklistEntryAction({ valueType, displayValue, reason });
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Added to Scam Blacklist.");
    setDisplayValue("");
    setReason("");
    router.refresh();
  }

  async function handleRemove(id: string) {
    setBusy(true);
    const res = await removeBlacklistEntryAction(id);
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Removed from blacklist.");
    router.refresh();
  }

  async function handleMaintenance() {
    setMaintBusy(true);
    const res = await runAdminMaintenanceAction();
    setMaintBusy(false);
    if ("error" in res && typeof res.error === "string") { toast.error(res.error); return; }
    const expired = "expiredDeals" in res ? res.expiredDeals : 0;
    toast.success(`Maintenance done: expired ${expired} stale deal(s).`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card className="rounded-2xl">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-1.5 text-base">
            <Wrench className="h-4 w-4 text-cta" />
            Stale Deal Maintenance
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="max-w-2xl text-muted-foreground">
            Expires idle unaccepted or unpaid deals older than 24 hours so RESERVED listings return to ACTIVE. Surrendered verification files are never auto-deleted.
          </p>
          <Button type="button" size="sm" onClick={handleMaintenance} disabled={maintBusy}>
            {maintBusy ? "Running..." : "Run Maintenance Now"}
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-1.5 text-base">
            <ShieldAlert className="h-4 w-4 text-destructive" />
            Scam Blacklist ({entries.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <form onSubmit={handleAdd} className="grid gap-2 sm:grid-cols-4">
            <select
              value={valueType}
              onChange={(e) => setValueType(e.target.value as typeof valueType)}
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
            >
              <option value="GCASH_NUMBER">GCash / Maya Number</option>
              <option value="GAME_ID">Game ID</option>
              <option value="FACEBOOK_URL">Facebook Link</option>
              <option value="USERNAME">Username</option>
            </select>
            <Input value={displayValue} onChange={(e) => setDisplayValue(e.target.value)} placeholder="Value (number, ID, FB URL...)" required />
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Confirmed scam reason" required />
            <Button type="submit" variant="destructive" disabled={busy}>Add to Blacklist</Button>
          </form>

          <div className="space-y-2">
            {paged.items.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">No blacklist entries yet.</p>
            ) : (
              paged.items.map((entry) => (
                <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="destructive" className="text-[10px]">{entry.valueType.replace("_", " ")}</Badge>
                      <span className="font-semibold text-foreground">{entry.displayValue}</span>
                    </div>
                    <p className="text-muted-foreground">{entry.reason}</p>
                  </div>
                  <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive" disabled={busy} onClick={() => handleRemove(entry.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))
            )}
          </div>
          <ListPagination page={paged.safePage} totalItems={entries.length} pageSize={BLACKLIST_PAGE_SIZE} onPageChange={setPage} />
        </CardContent>
      </Card>
    </div>
  );
}
