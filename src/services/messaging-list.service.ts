import "server-only";
import { prisma } from "@/lib/prisma";
import { getUserConversations } from "./messaging.service";
import type { ConversationListItem } from "@/components/messaging/conversation-read-badge";

export async function getDirectConversationListItems(
  userId: string,
): Promise<ConversationListItem[]> {
  const [conversations, unreadRows] = await Promise.all([
    getUserConversations(userId),
    prisma.$queryRaw<{ conversation_id: string; unread_count: number }[]>`
      SELECT m.conversation_id, COUNT(*)::int AS unread_count
      FROM public.messages m
      JOIN public.conversation_members cm
        ON cm.conversation_id = m.conversation_id
       AND cm.user_id = ${userId}::uuid
      JOIN public.conversations c
        ON c.id = m.conversation_id
      WHERE c.type = 'DIRECT'
        AND m.sender_id <> ${userId}::uuid
        AND m.unsent_at IS NULL
        AND NOT (${userId}::uuid = ANY(m.deleted_for_user_ids))
        AND (cm.hidden_at IS NULL OR m.created_at > cm.hidden_at)
        AND (cm.last_read_at IS NULL OR m.created_at > cm.last_read_at)
      GROUP BY m.conversation_id
    `,
  ]);

  const unreadMap = new Map(unreadRows.map((r) => [r.conversation_id, r.unread_count]));

  return conversations
    .filter((conv) => {
      const me = conv.members.find((m) => m.userId === userId);
      if (!me?.hiddenAt) return true;
      const lastMsg = conv.messages[0];
      return Boolean(lastMsg && lastMsg.createdAt > me.hiddenAt);
    })
    .map((conv) => {
    const other = conv.members.find((m) => m.userId !== userId);
    const lastMsg = conv.messages[0];
    const lastFromMe = Boolean(lastMsg && lastMsg.senderId === userId);
    const unreadCount = unreadMap.get(conv.id) ?? 0;
    const seenByOther = Boolean(
      lastMsg &&
        lastFromMe &&
        other?.lastReadAt &&
        other.lastReadAt >= lastMsg.createdAt,
    );

    return {
      id: conv.id,
      otherId: other?.userId ?? conv.id,
      otherName:
        other?.user.profile?.displayName ??
        other?.user.profile?.username ??
        "User",
      otherAvatarUrl: other?.user.profile?.avatarUrl ?? null,
      listingId: conv.listing?.id ?? null,
      listingTitle: conv.listing?.title ?? null,
      listingPriceCentavos: conv.listing?.priceCentavos ?? null,
      lastMessageBody: lastMsg ? (lastMsg.unsentAt ? "Message unsent" : lastMsg.body) : null,
      lastMessageAt: lastMsg?.createdAt.toISOString() ?? conv.updatedAt.toISOString(),
      unreadCount,
      readStatus: !lastMsg
        ? "none"
        : unreadCount > 0
          ? "unread_by_me"
          : lastFromMe
            ? seenByOther
              ? "seen_by_other"
              : "sent_unread"
            : "read_by_me",
    };
  });
}
