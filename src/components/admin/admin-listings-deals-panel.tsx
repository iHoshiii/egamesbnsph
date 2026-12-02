"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ExternalLink, Store } from "lucide-react";
import { toast } from "sonner";
import { moderateListingAction } from "@/app/actions/admin";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatTransactionTypeLabel } from "@/lib/utils/midman-fee";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListPagination, paginateList } from "@/components/ui/list-pagination";

const LIST_PAGE_SIZE = 20;

export interface AdminListingRow {
  id: string;
  title: string;
  game: string;
  categoryName: string;
  priceCentavos: number;
  status: string;
  sellerName: string;
  createdAt: string;
}

export interface AdminTransactionRow {
  id: string;
  listingTitle: string;
  transactionType: "DIRECT_BUY" | "ACCOUNT_SWAP" | "SWAP_WITH_CASH";
  status: string;
  amountCentavos: number;
  buyerName: string;
  sellerName: string;
  midmanName: string;
  updatedAt: string;
}

export function AdminListingsDealsPanel({
  listings,
  transactions,
}: {
  listings: AdminListingRow[];
  transactions: AdminTransactionRow[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [listingPage, setListingPage] = useState(1);
  const [txPage, setTxPage] = useState(1);
  const pagedListings = paginateList(listings, listingPage, LIST_PAGE_SIZE);
  const pagedTxs = paginateList(transactions, txPage, LIST_PAGE_SIZE);

  async function setListingStatus(id: string, status: "ACTIVE" | "PAUSED" | "REMOVED") {
    setBusyId(id);
    const res = await moderateListingAction(id, status);
    setBusyId(null);
    if (res.error) { toast.error(res.error); return; }
    toast.success(`Listing set to ${status}.`);
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-1.5 text-base">
            <Store className="h-4 w-4 text-sky-500" />
            Recent Listings ({listings.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {pagedListings.items.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">No listings yet.</p>
          ) : (
            pagedListings.items.map((l) => {
              const busy = busyId === l.id;
              return (
                <div key={l.id} className="space-y-1.5 rounded-xl border border-border/80 bg-muted/15 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/listings/${l.id}`} className="inline-flex min-w-0 items-center gap-1 font-semibold text-foreground hover:text-primary">
                      <span className="truncate">{l.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </Link>
                    <Badge variant={l.status === "ACTIVE" ? "default" : l.status === "REMOVED" ? "destructive" : "secondary"} className="shrink-0 text-[10px]">
                      {l.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {l.sellerName} · {l.categoryName} · {formatPhpFromCentavos(l.priceCentavos)}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {l.status !== "ACTIVE" && l.status !== "SOLD" && (
                      <Button size="sm" variant="secondary" className="h-6 px-2 text-[11px]" disabled={busy} onClick={() => setListingStatus(l.id, "ACTIVE")}>
                        Restore Active
                      </Button>
                    )}
                    {l.status === "ACTIVE" && (
                      <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" disabled={busy} onClick={() => setListingStatus(l.id, "PAUSED")}>
                        Pause
                      </Button>
                    )}
                    {l.status !== "REMOVED" && (
                      <Button size="sm" variant="destructive" className="h-6 px-2 text-[11px]" disabled={busy} onClick={() => setListingStatus(l.id, "REMOVED")}>
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <ListPagination page={pagedListings.safePage} totalItems={listings.length} pageSize={LIST_PAGE_SIZE} onPageChange={setListingPage} />
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-1.5 text-base">
            <ArrowLeftRight className="h-4 w-4 text-cta" />
            Recent Transactions ({transactions.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {pagedTxs.items.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">No transactions yet.</p>
          ) : (
            pagedTxs.items.map((t) => (
              <div key={t.id} className="space-y-1 rounded-xl border border-border/80 bg-muted/15 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate font-semibold text-foreground">{t.listingTitle}</span>
                  <div className="flex items-center gap-1">
                    <Badge variant="outline" className="text-[10px]">{formatTransactionTypeLabel(t.transactionType)}</Badge>
                    <Badge variant={t.status === "COMPLETED" ? "default" : t.status === "CANCELLED" ? "destructive" : "secondary"} className="text-[10px]">
                      {t.status}
                    </Badge>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {t.buyerName} &amp; {t.sellerName} · Midman: {t.midmanName}
                </p>
                <p className="text-[11px] font-medium text-foreground">
                  {formatPhpFromCentavos(t.amountCentavos)} · Updated {new Date(t.updatedAt).toLocaleString()}
                </p>
              </div>
            ))
          )}
          <ListPagination page={pagedTxs.safePage} totalItems={transactions.length} pageSize={LIST_PAGE_SIZE} onPageChange={setTxPage} />
        </CardContent>
      </Card>
    </div>
  );
}
