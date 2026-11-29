import "server-only";
import { getUserConversations } from "./messaging.service";
import type { ConversationListItem } from "@/components/messaging/messages-list-client";

export async function getDirectConversationListItems(
  userId: string,
): Promise<ConversationListItem[]> {
  const conversations = await getUserConversations(userId);
  return conversations.map((conv) => {
    const other = conv.members.find((m) => m.userId !== userId);
    const myMember = conv.members.find((m) => m.userId === userId);
    const lastMsg = conv.messages[0];
    const lastFromMe = Boolean(lastMsg && lastMsg.senderId === userId);
    const isUnread = Boolean(
      lastMsg &&
        !lastFromMe &&
        (!myMember?.lastReadAt || lastMsg.createdAt > myMember.lastReadAt),
    );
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
      listingTitle: conv.listing?.title ?? null,
      listingPriceCentavos: conv.listing?.priceCentavos ?? null,
      lastMessageBody: lastMsg?.body ?? null,
      readStatus: !lastMsg
        ? "none"
        : lastFromMe
          ? seenByOther
            ? "seen_by_other"
            : "sent_unread"
          : isUnread
            ? "unread_by_me"
            : "read_by_me",
    };
  });
}
