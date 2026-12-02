"use client";

import { useMemo, useState } from "react";
import { computeMidmanEarningsBreakdown } from "@/lib/utils/midman-earnings";
import { buildTimePeriodWindow, TIME_PERIOD_OPTIONS, type TimePeriod } from "@/lib/utils/time-periods";
import type { AdminCompletedFeeItem } from "@/services/admin-overview.service";
import { MidmanEarningsExportCard } from "@/components/statistics/midman-earnings-export-card";
import type { AdminMidmanRow } from "./admin-midmen-panel";

interface AdminMidmenEarningsSectionProps {
  midmen: AdminMidmanRow[];
  completedFees: AdminCompletedFeeItem[];
}

export function AdminMidmenEarningsSection({ midmen, completedFees }: AdminMidmenEarningsSectionProps) {
  const [period, setPeriod] = useState<TimePeriod>("MONTH");
  const activePeriod = TIME_PERIOD_OPTIONS.find((p) => p.id === period) ?? TIME_PERIOD_OPTIONS[2];

  const { breakdown, perMidmanRows } = useMemo(() => {
    const { startMs, endMs } = buildTimePeriodWindow(period, new Date());
    const inPeriod = completedFees.filter((f) => {
      const ts = Date.parse(f.date);
      return !Number.isNaN(ts) && ts >= startMs && ts < endMs;
    });
    const byMidman = new Map<string, { count: number; total: number }>();
    for (const f of inPeriod) {
      const cur = byMidman.get(f.midmanProfileId) ?? { count: 0, total: 0 };
      cur.count += 1;
      cur.total += f.feeCentavos;
      byMidman.set(f.midmanProfileId, cur);
    }
    return {
      breakdown: computeMidmanEarningsBreakdown(inPeriod),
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

  return (
    <MidmanEarningsExportCard
      title="All Midmen Earnings Breakdown"
      subtitle={`Combined completed midman fees (${activePeriod.label}) with 10% platform deduction.`}
      scopeLabel={`All Midmen Earnings (${activePeriod.label})`}
      fileSlug={`all-midmen-earnings-${period.toLowerCase()}`}
      breakdown={breakdown}
      perMidmanRows={perMidmanRows}
      headerControls={
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/30 p-1">
          {TIME_PERIOD_OPTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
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
  );
}
