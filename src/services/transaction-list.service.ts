import "server-only";
import { prisma } from "@/lib/prisma";
import { getUserTransactions } from "./transaction.service";

import type { TransactionListItem } from "@/types/transaction";
export type { TransactionListItem };

export async function getTransactionListItems(
  userId: string,
): Promise<TransactionListItem[]> {
  const [txs, unreadRows] = await Promise.all([
    getUserTransactions(userId),
    prisma.$queryRaw<{ conversation_id: string; unread_count: number }[]>`
      SELECT m.conversation_id, COUNT(*)::int AS unread_count
      FROM public.messages m
      JOIN public.conversation_members cm
        ON cm.conversation_id = m.conversation_id
       AND cm.user_id = ${userId}::uuid
      JOIN public.conversations c
        ON c.id = m.conversation_id
      JOIN public.transactions t
        ON t.conversation_id = c.id
      WHERE c.type = 'TRANSACTION'
        AND m.sender_id <> ${userId}::uuid
        AND m.unsent_at IS NULL
        AND NOT (${userId}::uuid = ANY(m.deleted_for_user_ids))
        AND (cm.last_read_at IS NULL OR m.created_at > cm.last_read_at)
      GROUP BY m.conversation_id
    `,
  ]);

  const unreadMap = new Map(unreadRows.map((r) => [r.conversation_id, r.unread_count]));

  return txs.map((tx) => {
    const lastMsg = tx.conversation.messages[0];
    const isMidman = tx.midmanProfile.userId === userId;
    const isSeller = tx.sellerId === userId;
    const buyerName = tx.buyer.profile?.displayName ?? tx.buyer.profile?.username ?? "Buyer";
    const sellerName = tx.seller.profile?.displayName ?? tx.seller.profile?.username ?? "Seller";
    const midmanName = tx.midmanProfile.displayName;
    const roomTitle = isMidman
      ? `${buyerName} + ${sellerName}`
      : isSeller
        ? `${buyerName} + ${midmanName}`
        : `${sellerName} + ${midmanName}`;
    const myLastReadAt = tx.conversation.members[0]?.lastReadAt ?? null;
    const pendingAssign = isMidman && tx.status === "MIDMAN_ASSIGNED" && !myLastReadAt ? 1 : 0;
    return {
      id: tx.id,
      conversationId: tx.conversationId,
      transactionType: tx.transactionType,
      roomTitle,
      listingTitle: tx.listing.title,
      role: isMidman ? "Midman" : isSeller ? "Seller" : "Buyer",
      queuePosition: tx.queueEntry?.position ?? null,
      midmanName,
      status: tx.status,
      priceCentavos: tx.agreedAmountCentavos ?? tx.listing.priceCentavos,
      lastMessageBody: lastMsg?.body ?? null,
      lastMessageAt: lastMsg?.createdAt.toISOString() ?? tx.updatedAt.toISOString(),
      unreadCount: (unreadMap.get(tx.conversationId) ?? 0) + pendingAssign,
    };
  });
}
