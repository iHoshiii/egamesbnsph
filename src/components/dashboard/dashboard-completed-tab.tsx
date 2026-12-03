"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { getGameConfig } from "@/lib/constants/games";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import type { MidmanCompletedTxItem } from "@/services/midman-dashboard.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DASHBOARD_PAGE_SIZE,
  DashboardFilterBar,
  DashboardPagination,
  matchesDateRange,
  type DateRangeFilter,
} from "./dashboard-filter-bar";

export function DashboardCompletedTab({ items }: { items: MidmanCompletedTxItem[] }) {
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<DateRangeFilter>("ALL");
  const [game, setGame] = useState("ALL");
  const [page, setPage] = useState(1);

  const q = search.trim().toLowerCase();
  const filtered = items.filter((tx) => {
    if (game !== "ALL" && tx.game !== game) return false;
    if (!matchesDateRange(tx.completedAt, dateRange)) return false;
    if (!q) return true;
    return (
      tx.listingTitle.toLowerCase().includes(q) ||
      tx.buyerName.toLowerCase().includes(q) ||
      tx.sellerName.toLowerCase().includes(q)
    );
  });

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / DASHBOARD_PAGE_SIZE)));
  const paged = filtered.slice((safePage - 1) * DASHBOARD_PAGE_SIZE, safePage * DASHBOARD_PAGE_SIZE);

  return (
    <div className="space-y-4">
      <DashboardFilterBar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        dateRange={dateRange}
        onDateRangeChange={(v) => { setDateRange(v); setPage(1); }}
        game={game}
        onGameChange={(v) => { setGame(v); setPage(1); }}
        placeholder="Search by listing, buyer, or seller..."
      />

      {paged.length === 0 ? (
        <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
          {items.length === 0 ? "No completed transactions yet." : "No matching completed transactions."}
        </div>
      ) : (
        <div className="space-y-3">
          {paged.map((tx) => (
            <div key={tx.id} className="flex flex-col justify-between gap-3 rounded-lg border p-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{getGameConfig(tx.game).shortLabel}</Badge>
                  <span className="font-semibold text-foreground">{tx.listingTitle}</span>
                  <Badge variant="secondary" className="gap-1 text-[10px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />Completed
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Buyer: {tx.buyerName} · Seller: {tx.sellerName} · Deal: {formatPhpFromCentavos(tx.agreedAmountCentavos)} · Fee: {formatPhpFromCentavos(tx.midmanFeeCentavos)}
                </p>
                <p className="text-[11px] text-muted-foreground" suppressHydrationWarning>
                  {new Date(tx.completedAt).toLocaleString("en-PH")}
                </p>
              </div>
              <Link href={`/transactions/${tx.id}`}>
                <Button variant="outline" size="sm" className="gap-1 text-xs">
                  View Room<ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          ))}
        </div>
      )}

      <DashboardPagination page={safePage} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
