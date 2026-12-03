"use client";

import { getGameConfig } from "@/lib/constants/games";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import type { StatsLedgerEntry, StatsSummary } from "@/types/statistics";

interface StatsBreakdownCardProps {
  summary: StatsSummary;
  entries: StatsLedgerEntry[];
  showMidmanRevenue: boolean;
}

export function StatsBreakdownCard({ summary, entries, showMidmanRevenue }: StatsBreakdownCardProps) {
  const totalVolume = summary.sellingCentavos + summary.expensesCentavos + (showMidmanRevenue ? summary.midmanCentavos : 0);
  const pct = (val: number) => (totalVolume > 0 ? Math.round((val / totalVolume) * 100) : 0);

  const byGame = new Map<string, { volume: number; count: number }>();
  for (const e of entries) {
    const prev = byGame.get(e.game) ?? { volume: 0, count: 0 };
    byGame.set(e.game, { volume: prev.volume + e.amountCentavos, count: prev.count + 1 });
  }
  const gameRows = [...byGame.entries()]
    .map(([game, stats]) => ({ game, ...stats }))
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 5);

  const segments = [
    { label: "Selling Revenue", amount: summary.sellingCentavos, share: pct(summary.sellingCentavos), bar: "bg-emerald-400", text: "text-emerald-400" },
    { label: "Expenses", amount: summary.expensesCentavos, share: pct(summary.expensesCentavos), bar: "bg-rose-400", text: "text-rose-400" },
    ...(showMidmanRevenue
      ? [{ label: "Midmanship Revenue", amount: summary.midmanCentavos, share: pct(summary.midmanCentavos), bar: "bg-cta", text: "text-cta" }]
      : []),
  ];

  return (
    <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-5">
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Volume Distribution</h2>
          <p className="text-xs text-muted-foreground">Share across completed transactions</p>
        </div>

        <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
          {totalVolume > 0 ? (
            segments.map((s) => (
              <div key={s.label} style={{ width: `${s.share}%` }} className={`${s.bar} transition-all`} />
            ))
          ) : (
            <div className="w-full bg-muted" />
          )}
        </div>

        <div className="space-y-2 pt-1">
          {segments.map((s) => (
            <div key={s.label} className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <span className={`h-2.5 w-2.5 rounded-full ${s.bar}`} />
                {s.label}
              </span>
              <span className="font-medium tabular-nums text-foreground">
                {formatPhpFromCentavos(s.amount)} <span className={`ml-1 text-[11px] ${s.text}`}>({s.share}%)</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 border-t border-border pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">By Game</p>
        {gameRows.length === 0 ? (
          <p className="text-xs text-muted-foreground">No completed deals in this period.</p>
        ) : (
          <div className="space-y-2">
            {gameRows.map((row) => {
              const cfg = getGameConfig(row.game);
              return (
                <div key={row.game} className="flex items-center justify-between text-xs">
                  <span className="truncate text-foreground">
                    {cfg.label} <span className="text-muted-foreground">({row.count})</span>
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {formatPhpFromCentavos(row.volume)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
