import "server-only";
import { prisma } from "@/lib/prisma";

import type { UnreadCounts } from "@/types/messaging";
export type { UnreadCounts };

// Uses PostgreSQL clock and latest message timestamp so client/DB clock skew never leaves unread stuck
export async function markConversationRead(
  conversationId: string,
  userId: string,
): Promise<string | null> {
  const rows = await prisma.$queryRaw<{ last_read_at: Date | null }[]>`
    UPDATE public.conversation_members
    SET last_read_at = GREATEST(
      now(),
      COALESCE(
        (SELECT MAX(created_at) FROM public.messages WHERE conversation_id = ${conversationId}::uuid),
        now()
      )
    )
    WHERE conversation_id = ${conversationId}::uuid
      AND user_id = ${userId}::uuid
    RETURNING last_read_at
  `;
  return rows[0]?.last_read_at ? rows[0].last_read_at.toISOString() : null;
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  body: string,
) {
  const member = await prisma.conversationMember.findUnique({
    where: {
      conversationId_userId: { conversationId, userId: senderId },
    },
    include: {
      conversation: {
        select: {
          type: true,
          transaction: {
            select: {
              buyerId: true,
              sellerId: true,
              status: true,
              setupStage: true,
              agreements: { where: { userId: senderId }, select: { id: true } },
            },
          },
          proposals: {
            where: { status: "ACCEPTED" },
            take: 1,
            select: { transaction: { select: { status: true } } },
          },
        },
      },
    },
  });

  if (!member) {
    throw new Error("You are not a member of this conversation.");
  }

  const activeTx = member.conversation.proposals[0]?.transaction;
  if (member.conversation.type === "DIRECT" && activeTx && !["CANCELLED", "COMPLETED"].includes(activeTx.status)) {
    throw new Error("Direct chat is locked. Please continue in the Transaction Room.");
  }
  const roomTx = member.conversation.transaction;
  if (member.conversation.type === "TRANSACTION" && roomTx?.status === "CANCELLED") {
    throw new Error("This transaction has ended. Return to your direct chat.");
  }
  if (member.conversation.type === "TRANSACTION" && roomTx?.status === "COMPLETED") {
    throw new Error("This transaction is completed. Return to your direct chat.");
  }
  const isParty = roomTx && (roomTx.buyerId === senderId || roomTx.sellerId === senderId);
  if (member.conversation.type === "TRANSACTION" && roomTx && !isParty && roomTx.status === "MIDMAN_ASSIGNED") {
    throw new Error("Accept the midman assignment before sending messages.");
  }
  if (member.conversation.type === "TRANSACTION" && isParty && roomTx.setupStage === "ACKNOWLEDGE_FLOW" && roomTx.agreements.length === 0) {
    throw new Error("Click Understand and Continue below to unlock chat.");
  }

  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: { conversationId, senderId, body },
      include: {
        sender: {
          select: {
            id: true,
            profile: { select: { username: true, displayName: true } },
          },
        },
      },
    }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    }),
  ]);

  await markConversationRead(conversationId, senderId);
  return message;
}

export async function getUnreadCounts(userId: string): Promise<UnreadCounts> {
  // Sum unread messages per channel plus pending MIDMAN_ASSIGNED requests for midmen
  const [msgRows, pendingAssignments] = await Promise.all([
    prisma.$queryRaw<{ type: string; unread: number }[]>`
      SELECT c.type::text AS type, COUNT(m.id)::int AS unread
      FROM public.conversation_members cm
      JOIN public.conversations c ON c.id = cm.conversation_id
      LEFT JOIN public.transactions t ON t.conversation_id = c.id
      JOIN public.messages m
        ON m.conversation_id = cm.conversation_id
       AND m.sender_id <> cm.user_id
       AND m.unsent_at IS NULL
       AND NOT (${userId}::uuid = ANY(m.deleted_for_user_ids))
       AND (cm.hidden_at IS NULL OR m.created_at > cm.hidden_at)
       AND (cm.last_read_at IS NULL OR m.created_at > cm.last_read_at)
      WHERE cm.user_id = ${userId}::uuid
        AND (c.type <> 'TRANSACTION' OR t.id IS NOT NULL)
      GROUP BY c.type
    `,
    prisma.transaction.count({
      where: {
        status: "MIDMAN_ASSIGNED",
        midmanProfile: { userId },
        conversation: {
          members: { some: { userId, lastReadAt: null } },
        },
      },
    }),
  ]);

  let direct = 0;
  let transaction = pendingAssignments;
  for (const r of msgRows) {
    if (r.type === "TRANSACTION") transaction += r.unread;
    else direct += r.unread;
  }
  return { direct, transaction };
}
