import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getUserTransactions } from "@/services/transaction.service";
import {
  TransactionsListClient,
  type TransactionListItem,
} from "@/components/transaction/transactions-list-client";

async function TransactionsListContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/transactions");

  const txs = await getUserTransactions(user.id);
  const initialItems: TransactionListItem[] = txs.map((tx) => {
    const myMember = tx.conversation.members[0];
    const lastMsg = tx.conversation.messages[0];
    return {
      id: tx.id,
      listingTitle: tx.listing.title,
      role:
        tx.midmanProfile.userId === user.id
          ? "Midman"
          : tx.sellerId === user.id
            ? "Seller"
            : "Buyer",
      queuePosition: tx.queueEntry?.position ?? null,
      midmanName: tx.midmanProfile.displayName,
      status: tx.status,
      priceCentavos: tx.agreedAmountCentavos ?? tx.listing.priceCentavos,
      isUnread: Boolean(
        lastMsg &&
          lastMsg.senderId !== user.id &&
          (!myMember?.lastReadAt || lastMsg.createdAt > myMember.lastReadAt),
      ),
    };
  });

  return <TransactionsListClient userId={user.id} initialItems={initialItems} />;
}

export default function TransactionsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-8"><div className="h-72 animate-pulse rounded-xl bg-muted" /></div>}>
      <TransactionsListContent />
    </Suspense>
  );
}
