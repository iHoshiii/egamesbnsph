import "server-only";
import { getTransactionDetail } from "./transaction.service";
import { createSignedReceiptUrl } from "./payment.service";
import { getSignedDisputeEvidenceUrl } from "./dispute.service";
import type { ChatMessageItem, ChatParticipant } from "@/components/messaging/chat-sync";
import type { FeePayerValue, SellerFeeModeValue } from "@/lib/utils/midman-fee";
import {
  parseFeeVotes,
  parseRoleVotes,
  type FeeVoteChoice,
  type RoleVoteChoice,
  type SetupStageValue,
} from "@/lib/utils/setup-votes";

export interface TransactionRoomState {
  id: string;
  conversationId: string;
  directConversationId: string | null;
  status: string;
  setupStage: SetupStageValue;
  buyerId: string;
  sellerId: string;
  roleVotes: Record<string, RoleVoteChoice>;
  feeVotes: Record<string, FeeVoteChoice>;
  listingTitle: string;
  listingPriceCentavos: number;
  buyerName: string;
  sellerName: string;
  midmanName: string;
  isBuyer: boolean;
  isSeller: boolean;
  isMidman: boolean;
  queuePosition: number | null;
  fulfillmentNotes: string | null;
  agreedAmountCentavos: number | null;
  midmanFeeCentavos: number | null;
  feePayer: FeePayerValue;
  sellerFeeMode: SellerFeeModeValue | null;
  termsNotes: string | null;
  buyerApproved: boolean;
  sellerApproved: boolean;
  paymentMethods: { id: string; methodName: string; accountName: string; accountNumberMasked: string; qrCodeUrl: string | null; isActive: boolean }[];
  payments: { id: string; purpose: "ESCROW" | "SELLER_FEE"; paymentMethodLabel: string | null; amountCentavos: number; status: string; referenceNumber: string | null; signedReceiptUrl: string | null }[];
  review: { vouchSlug: string; rating: number; comment: string } | null;
  dispute: { id: string; status: string; reason: string; evidence: { id: string; notes: string | null; signedUrl: string | null }[] } | null;
  events: { id: string; summary: string; createdAt: string }[];
  participants: Record<string, ChatParticipant>;
  initialMessages: ChatMessageItem[];
}

export async function getTransactionRoomState(
  transactionId: string,
  userId: string,
): Promise<TransactionRoomState | null> {
  const tx = await getTransactionDetail(transactionId, userId);
  if (!tx) return null;

  const [payments, dispute] = await Promise.all([
    Promise.all(
      tx.payments.map(async (p) => ({
        id: p.id,
        purpose: p.purpose,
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
  ]);

  const readMap = Object.fromEntries(
    tx.conversation.members.map((m) => [m.userId, m.lastReadAt?.toISOString() ?? null]),
  );
  const buyerName = tx.buyer.profile?.displayName ?? tx.buyer.profile?.username ?? "Buyer";
  const sellerName = tx.seller.profile?.displayName ?? tx.seller.profile?.username ?? "Seller";

  return {
    id: tx.id,
    conversationId: tx.conversationId,
    directConversationId: tx.proposal?.conversationId ?? null,
    status: tx.status,
    setupStage: tx.setupStage,
    buyerId: tx.buyerId,
    sellerId: tx.sellerId,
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
    paymentMethods: tx.midmanProfile.paymentMethods.map((pm) => ({
      id: pm.id,
      methodName: pm.methodName,
      accountName: pm.accountName,
      accountNumberMasked: pm.accountNumberMasked,
      qrCodeUrl: pm.qrCodeUrl,
      isActive: pm.isActive,
    })),
    payments,
    review: tx.review
      ? { vouchSlug: tx.review.vouchSlug, rating: tx.review.rating, comment: tx.review.comment }
      : null,
    dispute,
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
    initialMessages: tx.conversation.messages.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: m.sender.profile?.displayName ?? m.sender.profile?.username ?? "User",
      body: m.body,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}
