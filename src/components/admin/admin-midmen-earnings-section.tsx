"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { computeMidmanEarningsBreakdown } from "@/lib/utils/midman-earnings";
import { buildTimePeriodWindow, TIME_PERIOD_OPTIONS, type TimePeriod } from "@/lib/utils/time-periods";
import type { AdminCompletedFeeItem } from "@/services/admin-overview.service";
import { MidmanEarningsExportCard } from "@/components/statistics/midman-earnings-export-card";
import { Card, CardContent } from "@/components/ui/card";
import type { AdminMidmanRow } from "./admin-midmen-panel";

interface AdminMidmenEarningsSectionProps {
  midmen: AdminMidmanRow[];
  completedFees: AdminCompletedFeeItem[];
}

function DeltaText({ delta, compareLabel, currency }: { delta: number; compareLabel: string; currency?: boolean }) {
  const val = currency ? formatPhpFromCentavos(Math.abs(delta)) : Math.abs(delta).toLocaleString();
  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-500">
        <ArrowUp className="h-3 w-3 shrink-0" />
        {val} {compareLabel}
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-destructive">
        <ArrowDown className="h-3 w-3 shrink-0" />
        {val} {compareLabel}
      </span>
    );
  }
  return <span className="text-[11px] text-muted-foreground">0 {compareLabel}</span>;
}

export function AdminMidmenEarningsSection({ midmen, completedFees }: AdminMidmenEarningsSectionProps) {
  const [period, setPeriod] = useState<TimePeriod>("TODAY");
  const activePeriod = TIME_PERIOD_OPTIONS.find((p) => p.id === period) ?? TIME_PERIOD_OPTIONS[0];

  const { breakdown, prevBreakdown, perMidmanRows } = useMemo(() => {
    const { startMs, endMs, prevStartMs, prevEndMs } = buildTimePeriodWindow(period, new Date());
    const inPeriod: AdminCompletedFeeItem[] = [];
    const inPrev: AdminCompletedFeeItem[] = [];
    const byMidman = new Map<string, { count: number; total: number }>();

    for (const f of completedFees) {
      const ts = Date.parse(f.date);
      if (Number.isNaN(ts)) continue;
      if (ts >= startMs && ts < endMs) {
        inPeriod.push(f);
        const cur = byMidman.get(f.midmanProfileId) ?? { count: 0, total: 0 };
        cur.count += 1;
        cur.total += f.feeCentavos;
        byMidman.set(f.midmanProfileId, cur);
      } else if (ts >= prevStartMs && ts < prevEndMs) {
        inPrev.push(f);
      }
    }

    return {
      breakdown: computeMidmanEarningsBreakdown(inPeriod),
      prevBreakdown: computeMidmanEarningsBreakdown(inPrev),
      perMidmanRows: midmen.map((m) => {
        const agg = byMidman.get(m.id);
        return {
          displayName: m.displayName,
          username: m.username,
          completedCount: agg?.count ?? 0,
          earningsCentavos: agg?.total ?? 0,
        };
      }),
    };
  }, [completedFees, midmen, period]);

  const kpis = [
    {
      label: "Total Earning",
      value: formatPhpFromCentavos(breakdown.totalCentavos),
      delta: breakdown.totalCentavos - prevBreakdown.totalCentavos,
      currency: true,
      tone: "text-foreground",
    },
    {
      label: "Platform Earnings (10%)",
      value: formatPhpFromCentavos(breakdown.platformDeductionCentavos),
      delta: breakdown.platformDeductionCentavos - prevBreakdown.platformDeductionCentavos,
      currency: true,
      tone: "text-cta",
    },
    {
      label: "Total Midman Revenue",
      value: formatPhpFromCentavos(breakdown.netRevenueCentavos),
      delta: breakdown.netRevenueCentavos - prevBreakdown.netRevenueCentavos,
      currency: true,
      tone: "text-emerald-500",
    },
    {
      label: "Completed Deals",
      value: breakdown.tradeCount.toLocaleString(),
      delta: breakdown.tradeCount - prevBreakdown.tradeCount,
      currency: false,
      tone: "text-foreground",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="rounded-2xl border-border/80 bg-card shadow-xs">
            <CardContent className="space-y-1 p-4">
              <p className="text-xs font-medium text-muted-foreground">{kpi.label}</p>
              <p className={`text-2xl font-bold tabular-nums tracking-tight ${kpi.tone}`}>{kpi.value}</p>
              <DeltaText delta={kpi.delta} compareLabel={activePeriod.compareLabel} currency={kpi.currency} />
            </CardContent>
          </Card>
        ))}
      </div>

      <MidmanEarningsExportCard
        title="Earnings Breakdown"
        subtitle={`Combined midman fees across all midmen (${activePeriod.label}).`}
        scopeLabel={`Overall Earnings Breakdown (${activePeriod.label})`}
        fileSlug={`earnings-breakdown-${period.toLowerCase()}`}
        breakdown={breakdown}
        perMidmanRows={perMidmanRows}
        deductionLabel="Platform Earnings (10%)"
        revenueLabel="Total Midman Revenue"
        deductionAsRevenue
        headerControls={
          <div className="grid w-full grid-cols-4 items-center gap-0.5 rounded-xl border border-border bg-muted/30 p-1 sm:inline-flex sm:w-auto sm:gap-1">
            {TIME_PERIOD_OPTIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-1 py-1 text-center text-[10px] font-medium transition-colors sm:px-2 sm:text-[11px] ${
                  period === p.id
                    ? "bg-cta font-semibold text-cta-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        }
      />
    </div>
  );
}
