import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getAdminDashboardData, isAdminUser } from "@/services/admin.service";
import { getAdminOverviewData } from "@/services/admin-overview.service";
import { getAdminUsageStats } from "@/services/admin-usage.service";
import { listScamBlacklist } from "@/services/blacklist.service";
import { getMidmanProfileByUserId } from "@/services/midman.service";
import { getServerMfaStatus } from "@/services/mfa.service";
import { getReportTargetLabels } from "@/services/report.service";
import { getSignedDisputeEvidenceUrl } from "@/services/dispute.service";
import { AdminDashboardTabs } from "@/components/admin/admin-dashboard-tabs";
import { DashboardSwitcher } from "@/components/dashboard/dashboard-switcher";
import { MfaSetupBanner } from "@/components/security/mfa-setup-banner";

async function AdminContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (!(await isAdminUser(user.id))) redirect("/dashboard");

  const [{ disputes, reports, auditLogs }, overview, usage, midmanProfile, blacklist, mfa] = await Promise.all([
    getAdminDashboardData(),
    getAdminOverviewData(),
    getAdminUsageStats(),
    getMidmanProfileByUserId(user.id),
    listScamBlacklist(),
    getServerMfaStatus(),
  ]);
  if (process.env.REQUIRE_ADMIN_MIDMAN_MFA === "true" && !mfa.hasVerifiedTotp) {
    redirect("/settings#security-2fa");
  }

  const [targetLabels, reportProofUrls, disputesWithUrls] = await Promise.all([
    getReportTargetLabels(reports),
    Promise.all(
      reports.map(async (r) => [
        r.id,
        r.proofStoragePath ? await getSignedDisputeEvidenceUrl(r.proofStoragePath) : null,
      ] as const),
    ).then((entries) => Object.fromEntries(entries)),
    Promise.all(
      disputes.map(async (d) => ({
        id: d.id,
        status: d.status,
        reason: d.reason,
        listingTitle: d.transaction.listing.title,
        buyerName: d.transaction.buyer.profile?.displayName ?? "Buyer",
        sellerName: d.transaction.seller.profile?.displayName ?? "Seller",
        evidence: await Promise.all(
          d.evidence.map(async (ev) => ({
            id: ev.id,
            notes: ev.notes,
            signedUrl: await getSignedDisputeEvidenceUrl(ev.storagePath),
          })),
        ),
      })),
    ),
  ]);

  const reportRows = reports.map((r) => ({
    id: r.id,
    targetType: r.targetType,
    targetId: r.targetId,
    targetLabel: targetLabels[`${r.targetType}:${r.targetId}`] ?? null,
    reporterName: r.reporter.profile?.displayName ?? "User",
    reason: r.reason,
    proofUrl: reportProofUrls[r.id] ?? null,
    createdAt: r.createdAt.toISOString(),
  }));

  const auditRows = auditLogs.map((log) => ({
    id: log.id,
    action: log.action,
    targetType: log.targetType,
    actorName: log.actor.profile?.displayName ?? "Admin",
    metadata: log.metadata,
    createdAt: log.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-destructive" />
            <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Platform metrics, user control, midman verification, reports, disputes, and audit trail.
          </p>
        </div>
        <DashboardSwitcher isMidman={Boolean(midmanProfile)} openReportCount={reports.length} />
      </div>

      {!mfa.hasVerifiedTotp && <MfaSetupBanner roleLabel="Admin" />}

      <AdminDashboardTabs
        currentAdminId={user.id}
        metrics={{
          ...overview.metrics,
          openReports: reports.length,
          openDisputes: disputesWithUrls.length,
        }}
        usage={usage}
        completedMidmanFees={overview.completedMidmanFees}
        reports={reportRows}
        disputes={disputesWithUrls}
        users={overview.users}
        midmen={overview.midmen}
        listings={overview.listings}
        transactions={overview.transactions}
        blacklist={blacklist}
        auditLogs={auditRows}
      />
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><div className="h-96 animate-pulse rounded-2xl bg-muted" /></div>}>
      <AdminContent />
    </Suspense>
  );
}
