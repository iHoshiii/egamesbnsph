"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShieldAlert } from "lucide-react";
import { queryKeys } from "@/lib/query-keys";
import {
  moderateListingAction,
  moderateMidmanStatusAction,
  moderateUserAccountAction,
  updateReportStatusAction,
} from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminReportActionsProps {
  reportId: string;
  reportStatus: string;
  targetType: string;
  targetId: string;
  userStatus?: string | null;
  midmanStatus?: string | null;
}

type PendingAction = {
  label: string;
  run: () => Promise<{ ok?: boolean; error?: string }>;
  successMsg: string;
};

export function AdminReportActions({
  reportId,
  reportStatus,
  targetType,
  targetId,
  userStatus,
  midmanStatus,
}: AdminReportActionsProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);

  async function execute(action: PendingAction) {
    if (busy) return;
    setBusy(true);
    const res = await action.run();
    setBusy(false);
    setPending(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(action.successMsg);
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminOpenReports() });
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-base">
          <ShieldAlert className="h-4 w-4 text-destructive" />
          Moderation Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-xs">
        {pending && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3">
            <span className="font-semibold text-destructive">Confirm: {pending.label}?</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setPending(null)} disabled={busy}>Cancel</Button>
              <Button size="sm" variant="destructive" onClick={() => execute(pending)} disabled={busy}>
                {busy ? "Applying..." : "Confirm"}
              </Button>
            </div>
          </div>
        )}

        {targetType === "USER" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Account Status:</span>
              <Badge variant={userStatus === "ACTIVE" ? "secondary" : "destructive"}>{userStatus ?? "UNKNOWN"}</Badge>
              {userStatus !== "SUSPENDED" && (
                <Button size="sm" variant="outline" disabled={busy} onClick={() => setPending({ label: "Suspend User Account", run: () => moderateUserAccountAction(targetId, "SUSPENDED", reportId), successMsg: "User suspended and report marked reviewed." })}>
                  Suspend User
                </Button>
              )}
              {userStatus !== "BANNED" && (
                <Button size="sm" variant="destructive" disabled={busy} onClick={() => setPending({ label: "Ban User Account", run: () => moderateUserAccountAction(targetId, "BANNED", reportId), successMsg: "User banned and report marked reviewed." })}>
                  Ban User
                </Button>
              )}
              {userStatus && userStatus !== "ACTIVE" && (
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => setPending({ label: "Restore User to Active", run: () => moderateUserAccountAction(targetId, "ACTIVE"), successMsg: "User restored to active." })}>
                  Restore Active
                </Button>
              )}
            </div>

            {midmanStatus && (
              <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                <span className="text-muted-foreground">Midman Status:</span>
                <Badge variant={midmanStatus === "VERIFIED" ? "default" : "destructive"}>{midmanStatus}</Badge>
                {midmanStatus !== "SUSPENDED" && (
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => setPending({ label: "Suspend Midman", run: () => moderateMidmanStatusAction(targetId, "SUSPENDED", reportId), successMsg: "Midman suspended and report marked reviewed." })}>
                    Suspend Midman
                  </Button>
                )}
                {midmanStatus !== "REVOKED" && (
                  <Button size="sm" variant="destructive" disabled={busy} onClick={() => setPending({ label: "Revoke Midman", run: () => moderateMidmanStatusAction(targetId, "REVOKED", reportId), successMsg: "Midman revoked and report marked reviewed." })}>
                    Revoke Midman
                  </Button>
                )}
                {midmanStatus !== "VERIFIED" && (
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => setPending({ label: "Restore Midman Verified", run: () => moderateMidmanStatusAction(targetId, "VERIFIED"), successMsg: "Midman restored to verified." })}>
                    Restore Midman
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-t pt-3">
          {targetType === "LISTING" && (
            <Button size="sm" variant="destructive" disabled={busy} onClick={() => setPending({ label: "Remove Reported Listing", run: async () => { const r = await moderateListingAction(targetId, "REMOVED"); if (r.error) return r; return updateReportStatusAction(reportId, "REVIEWED"); }, successMsg: "Listing removed and report reviewed." })}>
              Remove Listing
            </Button>
          )}
          {reportStatus === "OPEN" && (
            <>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => execute({ label: "Mark Reviewed", run: () => updateReportStatusAction(reportId, "REVIEWED"), successMsg: "Report marked reviewed." })}>
                Mark Reviewed
              </Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => execute({ label: "Dismiss", run: () => updateReportStatusAction(reportId, "DISMISSED"), successMsg: "Report dismissed." })}>
                Dismiss Report
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
