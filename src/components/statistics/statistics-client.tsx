"use client";

import { useMemo, useState } from "react";
import { BarChart3, ReceiptText } from "lucide-react";
import {
  buildChartSeries,
  computeStatsSummary,
  filterEntriesByPeriod,
} from "@/lib/utils/statistics";
import type { StatsPeriod, UserStatisticsData } from "@/types/statistics";
import { StatsAreaChart } from "./stats-area-chart";
import { StatsBreakdownCard } from "./stats-breakdown-card";
import { StatsKpiCards } from "./stats-kpi-cards";
import { StatsLedgerTable } from "./stats-ledger-table";

const PERIODS: { id: StatsPeriod; label: string }[] = [
  { id: "7D", label: "7D" },
  { id: "30D", label: "30D" },
  { id: "90D", label: "90D" },
  { id: "ALL", label: "All Time" },
];

export function StatisticsClient({ data }: { data: UserStatisticsData }) {
  const [tab, setTab] = useState<"overview" | "ledger">("overview");
  const [period, setPeriod] = useState<StatsPeriod>("30D");
  const nowMs = data.generatedAtMs;

  const filtered = useMemo(
    () => filterEntriesByPeriod(data.entries, period, nowMs),
    [data.entries, period, nowMs],
  );
  const summary = useMemo(() => computeStatsSummary(filtered), [filtered]);
  const series = useMemo(
    () => buildChartSeries(filtered, period, nowMs),
    [filtered, period, nowMs],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <BarChart3 className="h-6 w-6 text-cta" />
            Statistics
          </h1>
          <p className="text-sm text-muted-foreground">
            {data.showMidmanRevenue
              ? "Track your selling revenue, buying expenses, and midmanship earnings."
              : "Track your selling revenue and buying expenses across completed deals."}
          </p>
        </div>

        <div className="grid w-full grid-cols-4 items-center gap-1 rounded-xl border border-border bg-card p-1 sm:inline-flex sm:w-auto">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                period === p.id
                  ? "bg-cta text-cta-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 border-b border-border pb-3 md:hidden">
        {[
          { id: "overview" as const, label: "Overview", icon: BarChart3, count: null },
          { id: "ledger" as const, label: "Transaction Ledger", icon: ReceiptText, count: filtered.length },
        ].map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors ${
              tab === id
                ? "bg-cta text-cta-foreground font-semibold shadow-xs"
                : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
            {count !== null && (
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${tab === id ? "bg-black/15" : "bg-muted-foreground/20"}`}>
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className={`${tab === "overview" ? "block" : "hidden md:block"} space-y-6`}>
        <StatsKpiCards
          summary={summary}
          series={series}
          showMidmanRevenue={data.showMidmanRevenue}
        />

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <StatsAreaChart series={series} showMidmanRevenue={data.showMidmanRevenue} />
          </div>
          <StatsBreakdownCard
            summary={summary}
            entries={filtered}
            showMidmanRevenue={data.showMidmanRevenue}
          />
        </div>
      </div>

      <div className={tab === "ledger" ? "block" : "hidden md:block"}>
        <StatsLedgerTable
          entries={filtered}
          showMidmanRevenue={data.showMidmanRevenue}
        />
      </div>
    </div>
  );
}
