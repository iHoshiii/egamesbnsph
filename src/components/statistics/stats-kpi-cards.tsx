"use client";

import { ArrowDownLeft, ArrowUpRight, Coins, Wallet } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { buildSmoothAreaPath } from "@/lib/utils/statistics";
import type { StatsChartPoint, StatsSummary } from "@/types/statistics";

interface StatsKpiCardsProps {
  summary: StatsSummary;
  series: StatsChartPoint[];
  showMidmanRevenue: boolean;
}

function MiniSparkline({ values, color }: { values: number[]; color: string }) {
  const maxVal = Math.max(...values, 1);
  const { linePath, areaPath } = buildSmoothAreaPath(values, maxVal, 110, 34, 2, 4);
  const gradId = `spark-${color.replace(/[^a-z0-9]/gi, "")}`;
  return (
    <svg viewBox="0 0 110 34" className="h-9 w-24 shrink-0 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
      {linePath && <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}

export function StatsKpiCards({ summary, series, showMidmanRevenue }: StatsKpiCardsProps) {
  const cards = [
    {
      label: "Selling Revenue",
      value: formatPhpFromCentavos(summary.sellingCentavos),
      sub: `${summary.sellingCount} sold ${summary.sellingCount === 1 ? "account" : "accounts"}`,
      icon: ArrowUpRight,
      accent: "text-emerald-400",
      badgeBg: "bg-emerald-500/10 text-emerald-400",
      sparkColor: "#34d399",
      values: series.map((p) => p.selling),
    },
    {
      label: "Expenses",
      value: formatPhpFromCentavos(summary.expensesCentavos),
      sub: `${summary.expensesCount} bought ${summary.expensesCount === 1 ? "account" : "accounts"}`,
      icon: ArrowDownLeft,
      accent: "text-rose-400",
      badgeBg: "bg-rose-500/10 text-rose-400",
      sparkColor: "#fb7185",
      values: series.map((p) => p.expenses),
    },
    ...(showMidmanRevenue
      ? [
          {
            label: "Midmanship Revenue",
            value: formatPhpFromCentavos(summary.midmanCentavos),
            sub: `${summary.midmanCount} completed ${summary.midmanCount === 1 ? "deal" : "deals"}`,
            icon: Coins,
            accent: "text-cta",
            badgeBg: "bg-cta/15 text-cta",
            sparkColor: "#facc15",
            values: series.map((p) => p.midman),
          },
        ]
      : []),
    {
      label: "Net Cash Flow",
      value: `${summary.netCentavos < 0 ? "-" : ""}${formatPhpFromCentavos(Math.abs(summary.netCentavos))}`,
      sub: summary.netCentavos >= 0 ? "Positive net balance" : "Net spend over revenue",
      icon: Wallet,
      accent: summary.netCentavos >= 0 ? "text-foreground" : "text-rose-400",
      badgeBg: "bg-muted text-muted-foreground",
      sparkColor: summary.netCentavos >= 0 ? "#e5e7eb" : "#fb7185",
      values: series.map((p) => Math.max(0, p.selling + p.midman - p.expenses)),
    },
  ];

  return (
    <div className={`grid gap-4 sm:grid-cols-2 ${showMidmanRevenue ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.label}
            className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-border/80"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {c.label}
              </span>
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${c.badgeBg}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className={`truncate text-2xl font-bold tracking-tight tabular-nums ${c.accent}`}>
                  {c.value}
                </p>
                <p className="text-xs text-muted-foreground">{c.sub}</p>
              </div>
              <MiniSparkline values={c.values} color={c.sparkColor} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
