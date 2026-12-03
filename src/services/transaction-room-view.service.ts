import "server-only";
import { getTransactionDetail } from "./transaction.service";
import { createSignedReceiptUrl } from "./payment.service";
import { getSignedDisputeEvidenceUrl } from "./dispute.service";
import { buildRoomSurrenderState } from "./surrender-view.service";
import { parseFeeVotes, parseRoleVotes } from "@/lib/utils/setup-votes";

import type { TransactionRoomState } from "@/types/transaction";
export type { TransactionRoomState };

export async function getTransactionRoomState(
  transactionId: string,
  userId: string,
): Promise<TransactionRoomState | null> {
  const tx = await getTransactionDetail(transactionId, userId);
  if (!tx) return null;

  const buyerName = tx.buyer.profile?.displayName ?? tx.buyer.profile?.username ?? "Buyer";
  const sellerName = tx.seller.profile?.displayName ?? tx.seller.profile?.username ?? "Seller";

  const [payments, dispute, surrender] = await Promise.all([
    Promise.all(
      tx.payments.map(async (p) => ({
        id: p.id,
        purpose: p.purpose,
        payerName: p.payerId === tx.sellerId ? sellerName : p.payerId === tx.buyerId ? buyerName : "User",
        paymentMethodLabel: p.paymentMethodLabel,
        amountCentavos: p.amountCentavos,
        status: p.status,
        referenceNumber: p.referenceNumber,
        signedReceiptUrl: p.receipts[0]
          ? await createSignedReceiptUrl(p.receipts[0].storagePath)
          : null,
      })),
    ),
    tx.dispute
      ? Promise.all(
          tx.dispute.evidence.map(async (ev) => ({
            id: ev.id,
            notes: ev.notes,
            signedUrl: await getSignedDisputeEvidenceUrl(ev.storagePath),
          })),
        ).then((evidence) => ({
          id: tx.dispute!.id,
          status: tx.dispute!.status,
          reason: tx.dispute!.reason,
          evidence,
        }))
      : Promise.resolve(null),
    buildRoomSurrenderState({
      surrenderStage: tx.surrenderStage,
      surrenderVotes: tx.surrenderVotes,
      surrenderRequiredUserIds: tx.surrenderRequiredUserIds,
      surrenders: tx.surrenders,
      buyerId: tx.buyerId,
      buyerName,
      sellerId: tx.sellerId,
      sellerName,
      currentUserId: userId,
      canViewPrivate: tx.midmanProfile.userId === userId,
    }),
  ]);

  const readMap = Object.fromEntries(
    tx.conversation.members.map((m) => [m.userId, m.lastReadAt?.toISOString() ?? null]),
  );

  return {
    id: tx.id,
    conversationId: tx.conversationId,
    directConversationId: tx.proposal?.conversationId ?? null,
    transactionType: tx.transactionType,
    status: tx.status,
    setupStage: tx.setupStage,
    buyerId: tx.buyerId,
    sellerId: tx.sellerId,
    midmanUserId: tx.midmanProfile.userId,
    roleVotes: parseRoleVotes(tx.roleVotes),
    feeVotes: parseFeeVotes(tx.feeVotes),
    listingTitle: tx.listing.title,
    listingPriceCentavos: tx.listing.priceCentavos,
    buyerName,
    sellerName,
    midmanName: tx.midmanProfile.displayName,
    isBuyer: tx.buyerId === userId,
    isSeller: tx.sellerId === userId,
    isMidman: tx.midmanProfile.userId === userId,
    queuePosition: tx.queueEntry?.position ?? null,
    fulfillmentNotes: tx.fulfillmentNotes,
    agreedAmountCentavos: tx.agreedAmountCentavos,
    midmanFeeCentavos: tx.midmanFeeCentavos,
    feePayer: tx.feePayer,
    sellerFeeMode: tx.sellerFeeMode,
    termsNotes: tx.termsNotes,
    buyerApproved: tx.agreements.some((a) => a.userId === tx.buyerId),
    sellerApproved: tx.agreements.some((a) => a.userId === tx.sellerId),
    updatedAt: tx.updatedAt.toISOString(),
    paymentMethods: tx.midmanProfile.paymentMethods.map((pm) => ({
      id: pm.id,
      methodName: pm.methodName,
      accountName: pm.accountName,
      accountNumberMasked: pm.accountNumberMasked,
      qrCodeUrl: pm.qrCodeUrl,
      isActive: pm.isActive,
    })),
    payments,
    reviews: tx.reviews.map((r) => ({
      id: r.id,
      reviewerId: r.reviewerId,
      reviewerName: r.reviewer.profile?.displayName ?? r.reviewer.profile?.username ?? "User",
      vouchSlug: r.vouchSlug,
      rating: r.rating,
      comment: r.comment,
    })),
    dispute,
    surrender,
    events: tx.events.map((ev) => ({
      id: ev.id,
      summary: ev.summary,
      createdAt: ev.createdAt.toISOString(),
    })),
    participants: {
      [tx.buyerId]: { id: tx.buyerId, name: buyerName, avatarUrl: tx.buyer.profile?.avatarUrl ?? null, lastReadAt: readMap[tx.buyerId] ?? null },
      [tx.sellerId]: { id: tx.sellerId, name: sellerName, avatarUrl: tx.seller.profile?.avatarUrl ?? null, lastReadAt: readMap[tx.sellerId] ?? null },
      [tx.midmanProfile.userId]: { id: tx.midmanProfile.userId, name: tx.midmanProfile.displayName, avatarUrl: tx.midmanProfile.user.profile?.avatarUrl ?? null, lastReadAt: readMap[tx.midmanProfile.userId] ?? null },
    },
    initialMessages: tx.conversation.messages
      .filter((m) => !m.deletedForUserIds.includes(userId))
      .map((m) => ({
        id: m.id,
        senderId: m.senderId,
        senderName: m.sender.profile?.displayName ?? m.sender.profile?.username ?? "User",
        body: m.unsentAt ? "Message unsent" : m.body,
        createdAt: m.createdAt.toISOString(),
        unsent: Boolean(m.unsentAt),
      })),
  };
}
