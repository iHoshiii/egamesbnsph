import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getTransactionRoomState } from "@/services/transaction-room-view.service";
import { markConversationRead } from "@/services/messaging-read.service";
import { TransactionRoomClient } from "@/components/transaction/transaction-room-client";

async function TransactionRoomContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentSessionUser();
  if (!user) redirect(`/login?next=/transactions/${id}`);

  const room = await getTransactionRoomState(id, user.id);
  if (!room) notFound();
  await markConversationRead(room.conversationId, user.id);

  return <TransactionRoomClient initialData={room} currentUserId={user.id} />;
}

export default function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-8"><div className="h-96 animate-pulse rounded-xl bg-muted" /></div>}>
      <TransactionRoomContent params={params} />
    </Suspense>
  );
}
