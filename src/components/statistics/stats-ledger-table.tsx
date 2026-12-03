"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getGameConfig } from "@/lib/constants/games";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { StatsEntryType, StatsLedgerEntry } from "@/types/statistics";

interface StatsLedgerTableProps {
  entries: StatsLedgerEntry[];
  showMidmanRevenue: boolean;
}

const PAGE_SIZE = 10;

const TYPE_META: Record<StatsEntryType, { label: string; sign: string; color: string; badge: string }> = {
  SALE: { label: "Sold", sign: "+", color: "text-emerald-400", badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  EXPENSE: { label: "Bought", sign: "-", color: "text-rose-400", badge: "bg-rose-500/15 text-rose-400 border-rose-500/30" },
  MIDMAN_FEE: { label: "Midman Fee", sign: "+", color: "text-cta", badge: "bg-cta/15 text-cta border-cta/30" },
};

export function StatsLedgerTable({ entries, showMidmanRevenue }: StatsLedgerTableProps) {
  const [filter, setFilter] = useState<"ALL" | StatsEntryType>("ALL");
  const [page, setPage] = useState(1);

  const filtered = filter === "ALL" ? entries : entries.filter((e) => e.type === filter);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const tabs: { id: "ALL" | StatsEntryType; label: string }[] = [
    { id: "ALL", label: "All Activity" },
    { id: "SALE", label: "Selling Revenue" },
    { id: "EXPENSE", label: "Expenses" },
    ...(showMidmanRevenue ? [{ id: "MIDMAN_FEE" as const, label: "Midmanship" }] : []),
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Transaction Ledger</h2>
          <p className="text-xs text-muted-foreground">{filtered.length} completed records</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setFilter(t.id); setPage(1); }}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filter === t.id ? "bg-cta text-cta-foreground font-semibold" : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-10 text-center text-xs text-muted-foreground">No completed records for this filter.</p>
      ) : (
        <div className="divide-y divide-border">
          {visible.map((entry) => {
            const meta = TYPE_META[entry.type];
            const game = getGameConfig(entry.game);
            const dateLabel = new Date(entry.date).toLocaleDateString("en-PH", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });
            return (
              <Link
                key={entry.id}
                href={`/transactions/${entry.transactionId}`}
                className="flex items-center justify-between gap-3 py-3 text-xs transition-colors hover:bg-muted/30"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className={`text-[10px] ${meta.badge}`}>{meta.label}</Badge>
                    <Badge variant="secondary" className="text-[10px]">{game.shortLabel}</Badge>
                    <span className="truncate font-medium text-foreground">{entry.title}</span>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {entry.counterparty} · {dateLabel}
                  </p>
                </div>
                <span className={`shrink-0 text-sm font-bold tabular-nums ${meta.color}`}>
                  {meta.sign}{formatPhpFromCentavos(entry.amountCentavos)}
                </span>
              </Link>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
          <span>Page {safePage} of {totalPages}</span>
          <div className="flex items-center gap-1.5">
            <Button type="button" variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="h-7 px-2 text-xs">
              <ChevronLeft className="h-3.5 w-3.5" />Prev
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="h-7 px-2 text-xs">
              Next<ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
