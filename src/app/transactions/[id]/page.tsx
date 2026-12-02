import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getTransactionRoomState } from "@/services/transaction-room-view.service";
import { getTransactionListItems } from "@/services/transaction-list.service";
import { markConversationRead } from "@/services/messaging-read.service";
import { TransactionsWorkspace } from "@/components/transaction/transactions-workspace";

async function TransactionRoomContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentSessionUser();
  if (!user) redirect(`/login?next=/transactions/${id}`);

  const [room, initialItems] = await Promise.all([
    getTransactionRoomState(id, user.id),
    getTransactionListItems(user.id),
  ]);
  if (!room) notFound();
  await markConversationRead(room.conversationId, user.id);

  return (
    <TransactionsWorkspace
      userId={user.id}
      initialItems={initialItems}
      initialSelectedId={room.id}
      initialActiveRoom={room}
      openRoomOnMobile
    />
  );
}

export default function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-[calc(100dvh-8rem)] animate-pulse bg-muted/30 md:h-[calc(100dvh-4rem)]" />}>
      <TransactionRoomContent params={params} />
    </Suspense>
  );
}
