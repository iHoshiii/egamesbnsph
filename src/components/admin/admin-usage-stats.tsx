"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { TIME_PERIOD_OPTIONS } from "@/lib/utils/time-periods";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AdminUsagePeriod, AdminUsageStatsMap } from "@/lib/utils/admin-usage";
import { AdminUsageChart } from "./admin-usage-chart";

interface AdminUsageStatsProps {
  usage: AdminUsageStatsMap;
}

function TrendDelta({
  delta,
  compareLabel,
  currency = false,
}: {
  delta: number;
  compareLabel: string;
  currency?: boolean;
}) {
  const formatted = currency ? formatPhpFromCentavos(Math.abs(delta)) : Math.abs(delta).toLocaleString();
  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-500">
        <ArrowUp className="h-3 w-3 shrink-0" />
        {formatted} {compareLabel}
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-destructive">
        <ArrowDown className="h-3 w-3 shrink-0" />
        {formatted} {compareLabel}
      </span>
    );
  }
  return <span className="text-[11px] text-muted-foreground">0 {compareLabel}</span>;
}

export function AdminUsageStats({ usage }: AdminUsageStatsProps) {
  const [period, setPeriod] = useState<AdminUsagePeriod>("TODAY");
  const stats = usage[period];
  const prev = stats.previous;
  const activePeriod = TIME_PERIOD_OPTIONS.find((p) => p.id === period) ?? TIME_PERIOD_OPTIONS[0];

  const items = [
    { label: "Active Users", value: stats.activeUsers.toLocaleString(), delta: stats.activeUsers - prev.activeUsers },
    { label: "New Signups", value: stats.newUsers.toLocaleString(), delta: stats.newUsers - prev.newUsers },
    { label: "Messages Sent", value: stats.messagesSent.toLocaleString(), delta: stats.messagesSent - prev.messagesSent },
    { label: "Listings Posted", value: stats.listingsCreated.toLocaleString(), delta: stats.listingsCreated - prev.listingsCreated },
    { label: "Deals Started", value: stats.dealsStarted.toLocaleString(), delta: stats.dealsStarted - prev.dealsStarted },
    {
      label: "Midman Earnings",
      value: formatPhpFromCentavos(stats.midmanEarningsCentavos),
      delta: stats.midmanEarningsCentavos - prev.midmanEarningsCentavos,
      currency: true,
    },
  ];

  return (
    <Card className="rounded-2xl border-border/80 bg-card shadow-xs">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">Admin Statistics &amp; User Usage</CardTitle>
          <p className="text-xs text-muted-foreground">
            Platform activity for {activePeriod.subtitle.toLowerCase()}.
          </p>
        </div>
        <div className="grid w-full grid-cols-4 items-center gap-0.5 rounded-xl border border-border bg-muted/30 p-1 sm:inline-flex sm:w-auto sm:gap-1">
          {TIME_PERIOD_OPTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-1 py-1.5 text-center text-[10px] font-medium transition-colors sm:px-2.5 sm:text-xs ${
                period === p.id
                  ? "bg-cta font-semibold text-cta-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {items.map((item) => (
            <div key={item.label} className="rounded-xl border border-border/70 bg-muted/20 p-3">
              <p className="text-[11px] font-medium text-muted-foreground">{item.label}</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{item.value}</p>
              <div className="mt-1">
                <TrendDelta delta={item.delta} compareLabel={activePeriod.compareLabel} currency={item.currency} />
              </div>
            </div>
          ))}
        </div>

        <AdminUsageChart series={stats.series} />
      </CardContent>
    </Card>
  );
}
