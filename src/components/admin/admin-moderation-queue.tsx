"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { moderateListingAction, updateReportStatusAction } from "@/app/actions/admin";
import { AdminDisputeCard } from "@/components/admin/admin-dispute-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ListPagination, paginateList } from "@/components/ui/list-pagination";

const MODERATION_PAGE_SIZE = 10;

export interface AdminReportRow {
  id: string;
  targetType: string;
  targetId: string;
  targetLabel: string | null;
  reporterName: string;
  reason: string;
  proofUrl: string | null;
  createdAt: string;
}

export interface AdminDisputeRow {
  id: string;
  status: string;
  reason: string;
  listingTitle: string;
  buyerName: string;
  sellerName: string;
  evidence: { id: string; notes: string | null; signedUrl: string | null }[];
}

export function AdminModerationQueue({
  reports,
  disputes,
}: {
  reports: AdminReportRow[];
  disputes: AdminDisputeRow[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reportPage, setReportPage] = useState(1);
  const [disputePage, setDisputePage] = useState(1);

  const pagedReports = paginateList(reports, reportPage, MODERATION_PAGE_SIZE);
  const pagedDisputes = paginateList(disputes, disputePage, MODERATION_PAGE_SIZE);

  async function handleReport(id: string, fn: () => Promise<{ ok?: boolean; error?: string }>, msg: string) {
    setBusyId(id);
    const res = await fn();
    setBusyId(null);
    if (res.error) { toast.error(res.error); return; }
    toast.success(msg);
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminOpenReports() });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Open Reports ({reports.length})</h2>
        {reports.length === 0 ? (
          <Card className="rounded-2xl"><CardContent className="py-8 text-center text-xs text-muted-foreground">No open reports.</CardContent></Card>
        ) : (
          <div className="space-y-2.5">
            {pagedReports.items.map((r) => {
              const busy = busyId === r.id;
              return (
                <Card key={r.id} className="rounded-2xl">
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-xs">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{r.targetType}</Badge>
                        {r.targetLabel && <span className="font-semibold text-foreground">{r.targetLabel}</span>}
                        <span className="text-muted-foreground">by {r.reporterName}</span>
                      </div>
                      <p className="break-words text-foreground">{r.reason || "No reason provided."}</p>
                      {r.proofUrl && (
                        <a href={r.proofUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                          View Proof <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      <Link href={`/admin/reports/${r.id}`}>
                        <Button size="sm" variant="default" type="button" className="h-7 text-xs">View Case</Button>
                      </Link>
                      {r.targetType === "LISTING" ? (
                        <Button size="sm" variant="destructive" className="h-7 text-xs" disabled={busy} onClick={() => handleReport(r.id, async () => { const m = await moderateListingAction(r.targetId, "REMOVED"); return m.error ? m : updateReportStatusAction(r.id, "REVIEWED"); }, "Listing removed and report reviewed.")}>
                          Remove Listing
                        </Button>
                      ) : (
                        <Button size="sm" variant="secondary" className="h-7 text-xs" disabled={busy} onClick={() => handleReport(r.id, () => updateReportStatusAction(r.id, "REVIEWED"), "Report marked reviewed.")}>
                          Mark Reviewed
                        </Button>
                      )}
                      <Button size="sm" variant="outline" className="h-7 text-xs" disabled={busy} onClick={() => handleReport(r.id, () => updateReportStatusAction(r.id, "DISMISSED"), "Report dismissed.")}>
                        Dismiss
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            <ListPagination page={pagedReports.safePage} totalItems={reports.length} pageSize={MODERATION_PAGE_SIZE} onPageChange={setReportPage} />
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Open Disputes ({disputes.length})</h2>
        {disputes.length === 0 ? (
          <Card className="rounded-2xl"><CardContent className="py-8 text-center text-xs text-muted-foreground">No open disputes.</CardContent></Card>
        ) : (
          <div className="space-y-3">
            <div className="grid gap-4 md:grid-cols-2">
              {pagedDisputes.items.map((d) => (<AdminDisputeCard key={d.id} dispute={d} />))}
            </div>
            <ListPagination page={pagedDisputes.safePage} totalItems={disputes.length} pageSize={MODERATION_PAGE_SIZE} onPageChange={setDisputePage} />
          </div>
        )}
      </section>
    </div>
  );
}
