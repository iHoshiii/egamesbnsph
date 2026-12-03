import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getTransactionListItems } from "@/services/transaction-list.service";
import { getTransactionRoomState } from "@/services/transaction-room-view.service";
import { TransactionsWorkspace } from "@/components/transaction/transactions-workspace";

async function TransactionsContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/transactions");

  const initialItems = await getTransactionListItems(user.id);
  const firstId = initialItems[0]?.id ?? null;
  const initialActiveRoom = firstId ? await getTransactionRoomState(firstId, user.id) : null;

  return (
    <TransactionsWorkspace
      userId={user.id}
      initialItems={initialItems}
      initialSelectedId={firstId}
      initialActiveRoom={initialActiveRoom}
    />
  );
}

export default function TransactionsPage() {
  return (
    <Suspense fallback={<div className="h-[calc(100dvh-8rem)] animate-pulse bg-muted/30 md:h-[calc(100dvh-4rem)]" />}>
      <TransactionsContent />
    </Suspense>
  );
}
