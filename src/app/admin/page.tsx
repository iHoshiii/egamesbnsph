import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ExternalLink, ShieldAlert } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getAdminDashboardData, isAdminUser } from "@/services/admin.service";
import { getReportTargetLabels } from "@/services/report.service";
import { getSignedDisputeEvidenceUrl } from "@/services/dispute.service";
import { moderateListingAction, updateReportStatusAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminDisputeCard } from "@/components/admin/admin-dispute-card";

async function AdminContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (!(await isAdminUser(user.id))) redirect("/dashboard");

  const { disputes, reports, auditLogs } = await getAdminDashboardData();
  const [targetLabels, reportProofUrls] = await Promise.all([
    getReportTargetLabels(reports),
    Promise.all(
      reports.map(async (r) => [
        r.id,
        r.proofStoragePath ? await getSignedDisputeEvidenceUrl(r.proofStoragePath) : null,
      ] as const),
    ).then((entries) => Object.fromEntries(entries)),
  ]);

  const disputesWithUrls = await Promise.all(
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
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold tracking-tight">Admin Moderation</h1>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Open Disputes ({disputesWithUrls.length})</h2>
        {disputesWithUrls.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open disputes.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {disputesWithUrls.map((d) => (<AdminDisputeCard key={d.id} dispute={d} />))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Open Reports ({reports.length})</h2>
        {reports.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open reports.</p>
        ) : (
          <div className="space-y-2">
            {reports.map((r) => {
              const targetLabel = targetLabels[`${r.targetType}:${r.targetId}`];
              const proofUrl = reportProofUrls[r.id];
              return (
                <Card key={r.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 py-3 text-xs">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{r.targetType}</Badge>
                        {targetLabel && (
                          <span className="font-semibold text-foreground">{targetLabel}</span>
                        )}
                        <span className="text-muted-foreground">
                          reported by {r.reporter.profile?.displayName ?? "User"}
                        </span>
                      </div>
                      <p className="break-words text-foreground">
                        {r.reason || <span className="text-muted-foreground">No reason provided.</span>}
                      </p>
                      {proofUrl && (
                        <a
                          href={proofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          View Proof <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {r.targetType === "LISTING" ? (
                        <form action={async () => { "use server"; await moderateListingAction(r.targetId, "REMOVED"); await updateReportStatusAction(r.id, "REVIEWED"); }}>
                          <Button size="sm" variant="destructive" type="submit">Remove Listing</Button>
                        </form>
                      ) : (
                        <form action={async () => { "use server"; await updateReportStatusAction(r.id, "REVIEWED"); }}>
                          <Button size="sm" variant="secondary" type="submit">Mark Reviewed</Button>
                        </form>
                      )}
                      <form action={async () => { "use server"; await updateReportStatusAction(r.id, "DISMISSED"); }}>
                        <Button size="sm" variant="outline" type="submit">Dismiss</Button>
                      </form>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Recent Audit Logs</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-xs">
            {auditLogs.length === 0 ? (
              <p className="text-muted-foreground">No audit events recorded yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap justify-between gap-2 border-b pb-1.5 last:border-0">
                  <span><strong>{log.action}</strong> ({log.targetType}) by {log.actor.profile?.displayName ?? "Admin"}</span>
                  <span className="text-muted-foreground">{log.createdAt.toLocaleString()}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-8"><div className="h-96 animate-pulse rounded-xl bg-muted" /></div>}>
      <AdminContent />
    </Suspense>
  );
}
