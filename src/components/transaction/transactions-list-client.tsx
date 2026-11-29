"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { queryKeys } from "@/lib/query-keys";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export interface TransactionListItem {
  id: string;
  listingTitle: string;
  role: string;
  queuePosition: number | null;
  midmanName: string;
  status: string;
  priceCentavos: number;
  isUnread: boolean;
}

async function fetchTransactions(): Promise<TransactionListItem[]> {
  const res = await fetch("/api/transactions", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load transactions.");
  const data = (await res.json()) as { items: TransactionListItem[] };
  return data.items;
}

export function TransactionsListClient({
  userId,
  initialItems,
}: {
  userId: string;
  initialItems: TransactionListItem[];
}) {
  const { data: items } = useQuery({
    queryKey: queryKeys.transactions(userId),
    queryFn: fetchTransactions,
    initialData: initialItems,
    staleTime: 60_000,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No transactions yet. Agree on a verified midman in{" "}
            <Link href="/messages" className="font-medium text-primary hover:underline">
              Messages
            </Link>{" "}
            to open a transaction room.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((tx) => (
            <Link key={tx.id} href={`/transactions/${tx.id}`} className="block">
              <Card className={`transition-colors hover:bg-accent/40 ${tx.isUnread ? "border-cta/60" : ""}`}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      <span className="font-semibold">{tx.listingTitle}</span>
                      {tx.isUnread && (
                        <Badge className="bg-destructive text-white text-[10px]">New</Badge>
                      )}
                      <Badge variant="outline">{tx.role}</Badge>
                      {tx.queuePosition !== null && (
                        <Badge variant="secondary">Queue #{tx.queuePosition}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">Midman: {tx.midmanName}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge>{tx.status}</Badge>
                    <span className="text-sm font-semibold text-primary">
                      {formatPhpFromCentavos(tx.priceCentavos)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
