"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Star } from "lucide-react";
import { toast } from "sonner";
import { moderateMidmanStatusAction } from "@/app/actions/admin";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import type { AdminCompletedFeeItem } from "@/services/admin-overview.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListPagination, paginateList } from "@/components/ui/list-pagination";
import { AdminMidmanEarningModal } from "./admin-midman-earning-modal";

const MIDMEN_PAGE_SIZE = 10;

export interface AdminMidmanRow {
  id: string;
  userId: string;
  displayName: string;
  username: string;
  email: string;
  verificationStatus: string;
  availabilityStatus: string;
  ratingAverage: number;
  completedCount: number;
  earningsCentavos: number;
}

export function AdminMidmenPanel({
  midmen,
  completedFees,
}: {
  midmen: AdminMidmanRow[];
  completedFees: AdminCompletedFeeItem[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedMidman, setSelectedMidman] = useState<AdminMidmanRow | null>(null);
  const [page, setPage] = useState(1);
  const totalEarningsCentavos = midmen.reduce((sum, m) => sum + m.earningsCentavos, 0);
  const paged = paginateList(midmen, page, MIDMEN_PAGE_SIZE);

  async function updateStatus(userId: string, status: "VERIFIED" | "SUSPENDED" | "REVOKED", name: string) {
    setBusyId(userId);
    const res = await moderateMidmanStatusAction(userId, status);
    setBusyId(null);
    if (res.error) { toast.error(res.error); return; }
    toast.success(`Updated ${name} to ${status}.`);
    router.refresh();
  }

  return (
    <>
      <Card className="rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
          <CardTitle className="text-base">Midman ({midmen.length})</CardTitle>
          <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            Total Earnings: {formatPhpFromCentavos(totalEarningsCentavos)}
          </span>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {paged.items.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">No midman profiles registered yet.</p>
          ) : (
            paged.items.map((m) => {
              const busy = busyId === m.userId;
              return (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/15 p-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link href={`/midmen/${m.id}`} className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary">
                        {m.displayName}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                      <span className="text-muted-foreground">@{m.username}</span>
                      <Badge variant={m.verificationStatus === "VERIFIED" ? "default" : "destructive"} className="h-4 px-1.5 text-[10px]">
                        {m.verificationStatus}
                      </Badge>
                      <Badge variant="outline" className="h-4 px-1.5 text-[10px]">{m.availabilityStatus}</Badge>
                    </div>
                    <p className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span>{m.email}</span>
                      <span className="inline-flex items-center gap-0.5 text-foreground">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {m.ratingAverage.toFixed(2)}
                      </span>
                      <span>{m.completedCount} completed trades</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        Earned: {formatPhpFromCentavos(m.earningsCentavos)}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="secondary" className="h-7 text-[11px]" onClick={() => setSelectedMidman(m)}>
                      Earning
                    </Button>
                    {m.verificationStatus !== "VERIFIED" && (
                      <Button size="sm" variant="default" className="h-7 text-[11px]" disabled={busy} onClick={() => updateStatus(m.userId, "VERIFIED", m.displayName)}>Verify</Button>
                    )}
                    {m.verificationStatus !== "SUSPENDED" && (
                      <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={busy} onClick={() => updateStatus(m.userId, "SUSPENDED", m.displayName)}>Suspend</Button>
                    )}
                    {m.verificationStatus !== "REVOKED" && (
                      <Button size="sm" variant="destructive" className="h-7 text-[11px]" disabled={busy} onClick={() => updateStatus(m.userId, "REVOKED", m.displayName)}>Revoke</Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <ListPagination page={paged.safePage} totalItems={midmen.length} pageSize={MIDMEN_PAGE_SIZE} onPageChange={setPage} />
        </CardContent>
      </Card>

      <AdminMidmanEarningModal
        midman={selectedMidman}
        completedFees={completedFees}
        onClose={() => setSelectedMidman(null)}
      />
    </>
  );
}
