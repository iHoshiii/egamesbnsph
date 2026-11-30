import "server-only";
import { prisma } from "@/lib/prisma";

export interface UnreadCounts {
  direct: number;
  transaction: number;
}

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
  });

  if (!member) {
    throw new Error("You are not a member of this conversation.");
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
  const memberships = await prisma.conversationMember.findMany({
    where: { userId },
    select: {
      lastReadAt: true,
      conversation: {
        select: {
          type: true,
          transaction: { select: { id: true } },
          messages: {
            where: { senderId: { not: userId } },
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { createdAt: true },
          },
        },
      },
    },
  });

  // Count unread direct chats and active transaction rooms separately
  let direct = 0;
  let transaction = 0;
  for (const m of memberships) {
    const latest = m.conversation.messages[0];
    if (!latest) continue;
    if (!m.lastReadAt || latest.createdAt > m.lastReadAt) {
      if (m.conversation.type === "TRANSACTION") {
        if (m.conversation.transaction) transaction += 1;
      } else {
        direct += 1;
      }
    }
  }
  return { direct, transaction };
}
