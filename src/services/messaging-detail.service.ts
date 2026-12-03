import "server-only";
import { getConversationDetail } from "./messaging.service";
import type { ChatRoomCache } from "@/components/messaging/chat-message-helpers";

export async function getInitialChatCache(
  conversationId: string,
  userId: string,
): Promise<ChatRoomCache | null> {
  const conversation = await getConversationDetail(conversationId, userId);
  if (!conversation) return null;

  const readByUser: Record<string, string> = {};
  const participants = Object.fromEntries(
    conversation.members.map((m) => {
      if (m.lastReadAt) readByUser[m.userId] = m.lastReadAt.toISOString();
      return [
        m.userId,
        {
          id: m.userId,
          name: m.user.profile?.displayName ?? m.user.profile?.username ?? "User",
          avatarUrl: m.user.profile?.avatarUrl ?? null,
          lastReadAt: m.lastReadAt?.toISOString() ?? null,
        },
      ];
    }),
  );

  const meMember = conversation.members.find((m) => m.userId === userId);
  const hiddenAtMs = meMember?.hiddenAt ? meMember.hiddenAt.getTime() : 0;
  const latest = conversation.proposals[0] ?? null;

  return {
    messages: conversation.messages
      .filter((m) => !m.deletedForUserIds.includes(userId) && m.createdAt.getTime() > hiddenAtMs)
      .map((m) => ({
        id: m.id,
        senderId: m.senderId,
        senderName: m.sender.profile?.displayName ?? m.sender.profile?.username ?? "User",
        body: m.unsentAt ? "Message unsent" : m.body,
        createdAt: m.createdAt.toISOString(),
        unsent: Boolean(m.unsentAt),
      })),
    readByUser,
    participants,
    isBuyer: conversation.listing ? conversation.listing.sellerId !== userId : true,
    listing: conversation.listing
      ? {
          id: conversation.listing.id,
          title: conversation.listing.title,
          priceCentavos: conversation.listing.priceCentavos,
        }
      : null,
    latestProposal: latest
      ? {
          id: latest.id,
          status: latest.status,
          transactionType: latest.transactionType,
          midmanProfileId: latest.midmanProfileId,
          midmanName: latest.midmanProfile.displayName,
          midmanFee: latest.midmanProfile.feeDescription,
          agreedPriceCentavos: latest.agreedPriceCentavos,
          midmanFeeCentavos: latest.midmanFeeCentavos,
          feePayer: latest.feePayer,
          sellerFeeMode: latest.sellerFeeMode,
          buyerId: latest.buyerId,
          sellerId: latest.sellerId,
          buyerName: participants[latest.buyerId]?.name ?? "Buyer",
          sellerName: participants[latest.sellerId]?.name ?? "Seller",
          buyerAccepted: Boolean(latest.buyerAcceptedAt),
          sellerAccepted: Boolean(latest.sellerAcceptedAt),
          proposedById: latest.proposedById,
          transactionId:
            latest.transaction && !["CANCELLED", "COMPLETED"].includes(latest.transaction.status)
              ? latest.transaction.id
              : null,
        }
      : null,
  };
}
