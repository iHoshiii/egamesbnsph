import {
  AlertTriangle,
  ArrowLeftRight,
  Flag,
  Handshake,
  Store,
  Users,
} from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Card, CardContent } from "@/components/ui/card";

export interface AdminMetrics {
  totalUsers: number;
  newUsers7d: number;
  suspendedOrBannedUsers: number;
  verifiedMidmen: number;
  totalMidmen: number;
  activeListings: number;
  totalListings: number;
  activeTransactions: number;
  completedTransactions: number;
  completedVolumeCentavos: number;
  totalMidmanEarningsCentavos: number;
  openReports: number;
  openDisputes: number;
}

export function AdminKpiGrid({ metrics }: { metrics: AdminMetrics }) {
  const cards = [
    {
      label: "Total Users",
      value: metrics.totalUsers.toLocaleString(),
      sub: `+${metrics.newUsers7d} last 7d · ${metrics.suspendedOrBannedUsers} restricted`,
      icon: Users,
      tone: "text-primary bg-primary/10",
    },
    {
      label: "Verified Midmen",
      value: `${metrics.verifiedMidmen}/${metrics.totalMidmen}`,
      sub: `Midman earnings: ${formatPhpFromCentavos(metrics.totalMidmanEarningsCentavos)}`,
      icon: Handshake,
      tone: "text-emerald-500 bg-emerald-500/10",
    },
    {
      label: "Active Listings",
      value: metrics.activeListings.toLocaleString(),
      sub: `${metrics.totalListings} total non-removed`,
      icon: Store,
      tone: "text-sky-500 bg-sky-500/10",
    },
    {
      label: "Completed Deals",
      value: metrics.completedTransactions.toLocaleString(),
      sub: `${metrics.activeTransactions} active · ${formatPhpFromCentavos(metrics.completedVolumeCentavos)}`,
      icon: ArrowLeftRight,
      tone: "text-cta bg-cta/15",
    },
    {
      label: "Open Reports",
      value: metrics.openReports.toLocaleString(),
      sub: metrics.openReports > 0 ? "Needs admin review" : "All clear",
      icon: Flag,
      tone: metrics.openReports > 0 ? "text-destructive bg-destructive/10" : "text-muted-foreground bg-muted",
    },
    {
      label: "Open Disputes",
      value: metrics.openDisputes.toLocaleString(),
      sub: metrics.openDisputes > 0 ? "Paused deals waiting" : "No active disputes",
      icon: AlertTriangle,
      tone: metrics.openDisputes > 0 ? "text-amber-500 bg-amber-500/10" : "text-muted-foreground bg-muted",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <Card key={c.label} className="rounded-2xl border-border/80 bg-card shadow-xs">
            <CardContent className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-muted-foreground">{c.label}</p>
                <p className="text-2xl font-bold tracking-tight text-foreground">{c.value}</p>
                <p className="truncate text-[11px] text-muted-foreground">{c.sub}</p>
              </div>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${c.tone}`}>
                <Icon className="h-4 w-4" />
              </span>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
