"use client";

import { Download } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import {
  buildMidmanEarningsCsv,
  type MidmanEarningsBreakdown,
  type MidmanSummaryExportRow,
} from "@/lib/utils/midman-earnings";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MidmanEarningsExportCardProps {
  title: string;
  subtitle: string;
  scopeLabel: string;
  fileSlug: string;
  breakdown: MidmanEarningsBreakdown;
  perMidmanRows?: MidmanSummaryExportRow[];
  deductionLabel?: string;
  revenueLabel?: string;
  deductionAsRevenue?: boolean;
  headerControls?: React.ReactNode;
}

export function MidmanEarningsExportCard({
  title,
  subtitle,
  scopeLabel,
  fileSlug,
  breakdown,
  perMidmanRows,
  deductionLabel = "Platform Deduction (10%)",
  revenueLabel = "Revenue",
  deductionAsRevenue = false,
  headerControls,
}: MidmanEarningsExportCardProps) {
  function handleExportCsv() {
    const csv = buildMidmanEarningsCsv(breakdown, scopeLabel, perMidmanRows, {
      deductionLabel,
      revenueLabel,
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `${fileSlug}-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const feeRows = [
    { label: "Direct Buying Fee", amount: breakdown.directBuyCentavos },
    { label: "Swapping Fee", amount: breakdown.accountSwapCentavos },
    { label: "Swapping + Add Fee", amount: breakdown.swapWithCashCentavos },
    ...(breakdown.otherCentavos > 0
      ? [{ label: "Other Fees", amount: breakdown.otherCentavos }]
      : []),
  ];

  return (
    <Card className="rounded-2xl border-border/80 bg-card shadow-xs">
      <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerControls}
          <Button type="button" size="sm" variant="outline" onClick={handleExportCsv} className="h-8 gap-1.5 text-xs">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 text-xs">
        <div className="divide-y divide-border/70 rounded-xl border border-border/80 bg-muted/15">
          {feeRows.map((row) => (
            <div key={row.label} className="flex items-center justify-between px-3.5 py-2.5">
              <span className="text-muted-foreground">{row.label}</span>
              <span className="font-medium tabular-nums text-foreground">
                {formatPhpFromCentavos(row.amount)}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between bg-muted/25 px-3.5 py-2.5 font-semibold">
            <span className="text-foreground">Total Earning</span>
            <span className="tabular-nums text-foreground">
              {formatPhpFromCentavos(breakdown.totalCentavos)}
            </span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-muted-foreground">{deductionLabel}</span>
            <span className={`font-medium tabular-nums ${deductionAsRevenue ? "text-cta" : "text-destructive"}`}>
              {deductionAsRevenue ? "" : "-"}
              {formatPhpFromCentavos(breakdown.platformDeductionCentavos)}
            </span>
          </div>
          <div className="flex items-center justify-between bg-emerald-500/10 px-3.5 py-3 text-sm font-bold">
            <span className="text-emerald-600 dark:text-emerald-400">{revenueLabel}</span>
            <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatPhpFromCentavos(breakdown.netRevenueCentavos)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
