"use client";

import { useState } from "react";
import type { AdminUsageStatsMap } from "@/lib/utils/admin-usage";
import type { AdminCompletedFeeItem } from "@/services/admin-overview.service";
import { AdminAuditLogsPanel, type AuditLogRow } from "./admin-audit-logs-panel";
import { AdminKpiGrid, type AdminMetrics } from "./admin-kpi-grid";
import { AdminListingsDealsPanel, type AdminListingRow, type AdminTransactionRow } from "./admin-listings-deals-panel";
import { AdminMidmenPanel, type AdminMidmanRow } from "./admin-midmen-panel";
import { AdminModerationQueue, type AdminDisputeRow, type AdminReportRow } from "./admin-moderation-queue";
import { AdminSecurityPanel, type BlacklistRow } from "./admin-security-panel";
import { AdminUsageStats } from "./admin-usage-stats";
import { AdminUsersPanel, type AdminUserRow } from "./admin-users-panel";

type AdminTab = "OVERVIEW" | "MODERATION" | "USERS" | "MIDMEN" | "INVENTORY" | "SECURITY" | "AUDIT";

interface AdminDashboardTabsProps {
  currentAdminId: string;
  metrics: AdminMetrics;
  usage: AdminUsageStatsMap;
  completedMidmanFees: AdminCompletedFeeItem[];
  reports: AdminReportRow[];
  disputes: AdminDisputeRow[];
  users: AdminUserRow[];
  midmen: AdminMidmanRow[];
  listings: AdminListingRow[];
  transactions: AdminTransactionRow[];
  blacklist: BlacklistRow[];
  auditLogs: AuditLogRow[];
}

export function AdminDashboardTabs(props: AdminDashboardTabsProps) {
  const [tab, setTab] = useState<AdminTab>("OVERVIEW");
  const modCount = props.reports.length + props.disputes.length;

  const tabs: { id: AdminTab; label: string; count?: number; alert?: boolean }[] = [
    { id: "OVERVIEW", label: "Overview" },
    { id: "MODERATION", label: "Moderation Queue", count: modCount, alert: modCount > 0 },
    { id: "USERS", label: "Users", count: props.users.length },
    { id: "MIDMEN", label: "Midmen", count: props.midmen.length },
    { id: "INVENTORY", label: "Listings & Deals" },
    { id: "SECURITY", label: "Security & Blacklist", count: props.blacklist.length },
    { id: "AUDIT", label: "Audit Logs", count: props.auditLogs.length },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-xs">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                active ? "bg-cta font-semibold text-cta-foreground shadow-xs" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <span>{t.label}</span>
              {typeof t.count === "number" && (
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  t.alert ? "bg-destructive text-white" : active ? "bg-black/15 text-cta-foreground" : "bg-muted text-muted-foreground"
                }`}>
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === "OVERVIEW" && (
        <div className="space-y-5">
          <AdminKpiGrid metrics={props.metrics} />
          <AdminUsageStats usage={props.usage} />
        </div>
      )}
      {tab === "MODERATION" && <AdminModerationQueue reports={props.reports} disputes={props.disputes} />}
      {tab === "USERS" && <AdminUsersPanel users={props.users} currentAdminId={props.currentAdminId} />}
      {tab === "MIDMEN" && (
        <AdminMidmenPanel
          midmen={props.midmen}
          completedFees={props.completedMidmanFees}
        />
      )}
      {tab === "INVENTORY" && <AdminListingsDealsPanel listings={props.listings} transactions={props.transactions} />}
      {tab === "SECURITY" && <AdminSecurityPanel entries={props.blacklist} />}
      {tab === "AUDIT" && <AdminAuditLogsPanel auditLogs={props.auditLogs} />}
    </div>
  );
}
