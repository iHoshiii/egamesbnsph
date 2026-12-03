"use client";

import { useMemo, useState } from "react";
import { BarChart3, ReceiptText, Wallet } from "lucide-react";
import { computeMidmanEarningsBreakdown } from "@/lib/utils/midman-earnings";
import { TIME_PERIOD_OPTIONS } from "@/lib/utils/time-periods";
import {
  buildChartSeries,
  computeStatsSummary,
  filterEntriesByPeriod,
} from "@/lib/utils/statistics";
import type { StatsPeriod, UserStatisticsData } from "@/types/statistics";
import { MidmanEarningsExportCard } from "./midman-earnings-export-card";
import { StatsAreaChart } from "./stats-area-chart";
import { StatsBreakdownCard } from "./stats-breakdown-card";
import { StatsKpiCards } from "./stats-kpi-cards";
import { StatsLedgerTable } from "./stats-ledger-table";

type StatsTab = "overview" | "earnings" | "ledger";

export function StatisticsClient({ data }: { data: UserStatisticsData }) {
  const [tab, setTab] = useState<StatsTab>("overview");
  const [period, setPeriod] = useState<StatsPeriod>("TODAY");
  const nowMs = data.generatedAtMs;
  const activePeriod = TIME_PERIOD_OPTIONS.find((p) => p.id === period) ?? TIME_PERIOD_OPTIONS[0];

  const filtered = useMemo(
    () => filterEntriesByPeriod(data.entries, period, nowMs),
    [data.entries, period, nowMs],
  );
  const summary = useMemo(() => computeStatsSummary(filtered), [filtered]);
  const series = useMemo(
    () => buildChartSeries(filtered, period, nowMs),
    [filtered, period, nowMs],
  );
  const midmanBreakdown = useMemo(
    () =>
      computeMidmanEarningsBreakdown(
        filtered
          .filter((e) => e.type === "MIDMAN_FEE")
          .map((e) => ({ transactionType: e.transactionType ?? "OTHER", feeCentavos: e.amountCentavos })),
      ),
    [filtered],
  );

  const tabs: { id: StatsTab; label: string; icon: typeof BarChart3; count: number | null }[] = [
    { id: "overview", label: "Overview", icon: BarChart3, count: null },
    ...(data.showMidmanRevenue
      ? [{ id: "earnings" as const, label: "Earnings", icon: Wallet, count: null }]
      : []),
    { id: "ledger", label: "Transaction Ledger", icon: ReceiptText, count: filtered.length },
  ];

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
              ? "Track your personal selling revenue, buying expenses, and midman earnings."
              : "Track your personal selling revenue and buying expenses across completed deals."}
          </p>
        </div>

        <div className="grid w-full grid-cols-4 items-center gap-0.5 rounded-xl border border-border bg-card p-1 sm:inline-flex sm:w-auto sm:gap-1">
          {TIME_PERIOD_OPTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-1 py-1.5 text-center text-[10px] font-medium transition-colors sm:px-3 sm:text-xs ${
                period === p.id
                  ? "bg-cta font-semibold text-cta-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-xs">
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors sm:flex-none ${
              tab === id
                ? "bg-cta font-semibold text-cta-foreground shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{label}</span>
            {count !== null && (
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${tab === id ? "bg-black/15" : "bg-muted text-muted-foreground"}`}>
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <StatsKpiCards summary={summary} series={series} showMidmanRevenue={data.showMidmanRevenue} />
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <StatsAreaChart series={series} showMidmanRevenue={data.showMidmanRevenue} />
            </div>
            <StatsBreakdownCard summary={summary} entries={filtered} showMidmanRevenue={data.showMidmanRevenue} />
          </div>
        </div>
      )}

      {tab === "earnings" && data.showMidmanRevenue && (
        <MidmanEarningsExportCard
          title="Earnings Breakdown"
          subtitle={`Your completed midman fee breakdown (${activePeriod.label}).`}
          scopeLabel={`My Midman Earnings (${activePeriod.label})`}
          fileSlug={`my-midman-earnings-${period.toLowerCase()}`}
          breakdown={midmanBreakdown}
        />
      )}

      {tab === "ledger" && (
        <StatsLedgerTable entries={filtered} showMidmanRevenue={data.showMidmanRevenue} />
      )}
    </div>
  );
}
