"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import type { AdminSurrenderSummaryRow } from "@/services/admin-surrender.service";
import type { RoomSurrenderItem } from "@/types/surrender";
import { SurrenderDetailsCard } from "@/components/transaction/surrender-details-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ListPagination, paginateList } from "@/components/ui/list-pagination";

const INFO_PAGE_SIZE = 20;

export function AdminInformationPanel({ records }: { records: AdminSurrenderSummaryRow[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedRow, setSelectedRow] = useState<AdminSurrenderSummaryRow | null>(null);
  const [detail, setDetail] = useState<RoomSurrenderItem | null>(null);
  const [loading, setLoading] = useState(false);

  const q = query.trim().toLowerCase();
  const filtered = records.filter((r) => {
    if (!q) return true;
    return [r.userName, r.username, r.fullName, r.listingTitle, r.midmanName].some((v) =>
      v.toLowerCase().includes(q),
    );
  });
  const paged = paginateList(filtered, page, INFO_PAGE_SIZE);

  async function handleOpenInfo(row: AdminSurrenderSummaryRow) {
    setSelectedRow(row);
    setDetail(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/surrenders/${row.id}`);
      const data = (await res.json().catch(() => ({}))) as { item?: RoomSurrenderItem; error?: string };
      if (!res.ok || !data.item) throw new Error(data.error ?? "Failed to load verification info.");
      setDetail(data.item);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load verification info.");
      setSelectedRow(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Card className="rounded-2xl">
        <CardHeader className="space-y-3 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">
              Surrendered Information ({filtered.length} of {records.length})
            </CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search user, @username, full name, deal..."
                className="h-8 pl-8 text-xs"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-2 text-xs">
          {paged.items.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              {records.length === 0 ? "No surrendered verification info yet." : "No matching users found."}
            </p>
          ) : (
            paged.items.map((row) => (
              <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/15 p-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-foreground">{row.userName}</span>
                    <span className="text-muted-foreground">@{row.username}</span>
                    <Badge variant="outline" className="h-4 px-1.5 text-[10px]">{row.roleLabel}</Badge>
                    <Badge
                      variant={row.status === "APPROVED" ? "default" : row.status === "REJECTED" ? "destructive" : "secondary"}
                      className="h-4 px-1.5 text-[10px]"
                    >
                      {row.status}
                    </Badge>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    Full Name: <span className="font-medium text-foreground">{row.fullName}</span> · Deal: {row.listingTitle} · Midman: {row.midmanName} · {new Date(row.submittedAt).toLocaleDateString()}
                  </p>
                </div>

                <Button type="button" size="sm" variant="secondary" className="h-7 shrink-0 text-[11px]" onClick={() => handleOpenInfo(row)}>
                  Information
                </Button>
              </div>
            ))
          )}
          <ListPagination page={paged.safePage} totalItems={filtered.length} pageSize={INFO_PAGE_SIZE} onPageChange={setPage} />
        </CardContent>
      </Card>

      <Dialog open={Boolean(selectedRow)} onOpenChange={(open) => { if (!open) { setSelectedRow(null); setDetail(null); } }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {selectedRow ? `${selectedRow.userName} (@${selectedRow.username}) Verification Info` : "Verification Info"}
            </DialogTitle>
          </DialogHeader>
          {loading ? (
            <div className="h-48 animate-pulse rounded-xl bg-muted" />
          ) : detail ? (
            <SurrenderDetailsCard item={detail} />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
