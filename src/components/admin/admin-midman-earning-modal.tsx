"use client";

import { useMemo, useState } from "react";
import { computeMidmanEarningsBreakdown } from "@/lib/utils/midman-earnings";
import { buildTimePeriodWindow, TIME_PERIOD_OPTIONS, type TimePeriod } from "@/lib/utils/time-periods";
import type { AdminCompletedFeeItem } from "@/services/admin-overview.service";
import { MidmanEarningsExportCard } from "@/components/statistics/midman-earnings-export-card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { AdminMidmanRow } from "./admin-midmen-panel";

interface AdminMidmanEarningModalProps {
  midman: AdminMidmanRow | null;
  completedFees: AdminCompletedFeeItem[];
  onClose: () => void;
}

export function AdminMidmanEarningModal({
  midman,
  completedFees,
  onClose,
}: AdminMidmanEarningModalProps) {
  const [period, setPeriod] = useState<TimePeriod>("TODAY");
  const activePeriod = TIME_PERIOD_OPTIONS.find((p) => p.id === period) ?? TIME_PERIOD_OPTIONS[0];

  const breakdown = useMemo(() => {
    if (!midman) return computeMidmanEarningsBreakdown([]);
    const { startMs, endMs } = buildTimePeriodWindow(period, new Date());
    const inPeriod = completedFees.filter((f) => {
      if (f.midmanProfileId !== midman.id) return false;
      const ts = Date.parse(f.date);
      return !Number.isNaN(ts) && ts >= startMs && ts < endMs;
    });
    return computeMidmanEarningsBreakdown(inPeriod);
  }, [completedFees, midman, period]);

  return (
    <Dialog open={Boolean(midman)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {midman ? `${midman.displayName} (@${midman.username}) Earnings` : "Midman Earnings"}
          </DialogTitle>
        </DialogHeader>
        {midman && (
          <MidmanEarningsExportCard
            title={`${midman.displayName} Earnings Breakdown`}
            subtitle={`Completed midman fees (${activePeriod.label}) with 10% platform deduction.`}
            scopeLabel={`${midman.displayName} (@${midman.username}) Earnings (${activePeriod.label})`}
            fileSlug={`${midman.username}-earnings-${period.toLowerCase()}`}
            breakdown={breakdown}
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
        )}
      </DialogContent>
    </Dialog>
  );
}
