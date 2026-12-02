import "server-only";
import { prisma } from "@/lib/prisma";
import { createInitialSwapFlow, serializeSwapFlowState } from "@/lib/utils/swap-flow";
import {
  buildAccountBindingGuideMessage,
  SYSTEM_MESSAGE_PREFIX,
} from "@/lib/utils/transaction-messages";

export async function verifyPayment(
  paymentId: string,
  midmanUserId: string,
  decision: "VERIFIED" | "REJECTED",
  notes?: string,
) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      transaction: {
        include: {
          midmanProfile: { select: { userId: true, displayName: true } },
          buyer: { select: { profile: { select: { displayName: true, username: true } } } },
          seller: { select: { profile: { select: { displayName: true, username: true } } } },
          payments: { select: { id: true, purpose: true, status: true } },
        },
      },
    },
  });

  if (!payment || payment.transaction.midmanProfile.userId !== midmanUserId) {
    throw new Error("Only the assigned midman can verify payments.");
  }
  if (payment.status !== "SUBMITTED") {
    throw new Error("Payment is not in SUBMITTED state.");
  }

  const tx = payment.transaction;
  const needsEscrow = !(tx.transactionType === "ACCOUNT_SWAP" && tx.feePayer === "SELLER" && tx.sellerFeeMode === "PAY_DIRECT");
  const needsSellerFee =
    (tx.transactionType === "ACCOUNT_SWAP" && tx.feePayer === "SPLIT") ||
    (tx.feePayer === "SELLER" && tx.sellerFeeMode === "PAY_DIRECT");
  const updatedPayments = tx.payments.map((p) =>
    p.id === paymentId ? { ...p, status: decision } : p,
  );
  const escrowVerified =
    !needsEscrow || updatedPayments.some((p) => p.purpose === "ESCROW" && p.status === "VERIFIED");
  const sellerFeeVerified =
    !needsSellerFee ||
    updatedPayments.some((p) => p.purpose === "SELLER_FEE" && p.status === "VERIFIED");

  const nextTxStatus =
    decision === "REJECTED"
      ? "PAYMENT_PENDING"
      : escrowVerified && sellerFeeVerified
        ? "PAYMENT_VERIFIED"
        : "PAYMENT_SUBMITTED";

  const buyerName = tx.buyer.profile?.displayName ?? tx.buyer.profile?.username ?? "Buyer";
  const sellerName = tx.seller.profile?.displayName ?? tx.seller.profile?.username ?? "Seller";
  const midmanName = tx.midmanProfile.displayName;
  const isSwap = tx.transactionType === "ACCOUNT_SWAP" || tx.transactionType === "SWAP_WITH_CASH";
  const swapNotes =
    nextTxStatus === "PAYMENT_VERIFIED" && isSwap
      ? serializeSwapFlowState(createInitialSwapFlow(tx.transactionType, tx.buyerId, tx.sellerId))
      : undefined;
  const payerName = payment.payerId === tx.sellerId ? sellerName : buyerName;
  const summary =
    decision === "VERIFIED"
      ? `Payment from @${payerName} has been verified.`
      : `Payment from @${payerName} has been rejected${notes ? `: ${notes}` : "."}`;

  const now = new Date();
  const verifiedMessages =
    nextTxStatus !== "PAYMENT_VERIFIED"
      ? []
      : isSwap
        ? [
            prisma.message.create({
              data: {
                conversationId: tx.conversationId,
                senderId: midmanUserId,
                body:
                  tx.transactionType === "ACCOUNT_SWAP"
                    ? `${SYSTEM_MESSAGE_PREFIX}Midman fee verified! Both parties must now vote below on whose account will be held by the midman. The owner of the held account will be **Trader 1**.`
                    : `${SYSTEM_MESSAGE_PREFIX}Payment verified! @${sellerName} is **Trader 1** (account to be held) and @${buyerName} is **Trader 2** (cash adder). @${midmanName}, please send the hold email address below where @${sellerName} can rebind the account.`,
                createdAt: new Date(now.getTime() + 10),
              },
            }),
          ]
        : [
            prisma.message.create({
              data: {
                conversationId: tx.conversationId,
                senderId: midmanUserId,
                body: buildAccountBindingGuideMessage(),
                createdAt: new Date(now.getTime() + 10),
              },
            }),
            prisma.message.create({
              data: {
                conversationId: tx.conversationId,
                senderId: midmanUserId,
                body: `@${sellerName} payment is now on hold. You can now release the account to the buyer. Once both of you confirmed the transaction as done, I will release the payment. Take your time reading the system notice above.`,
                createdAt: new Date(now.getTime() + 20),
              },
            }),
          ];

  const ops = [
    prisma.payment.update({ where: { id: paymentId }, data: { status: decision } }),
    prisma.paymentVerification.create({
      data: { paymentId, midmanUserId, decision, notes: notes ?? null },
    }),
    prisma.transaction.update({
      where: { id: payment.transactionId },
      data: { status: nextTxStatus, ...(swapNotes !== undefined ? { fulfillmentNotes: swapNotes } : {}) },
    }),
    prisma.transactionEvent.create({
      data: {
        transactionId: payment.transactionId,
        actorId: midmanUserId,
        eventType: `PAYMENT_${decision}`,
        summary,
      },
    }),
    prisma.message.create({
      data: {
        conversationId: tx.conversationId,
        senderId: midmanUserId,
        body: summary,
        createdAt: now,
      },
    }),
    ...(nextTxStatus === "PAYMENT_VERIFIED"
      ? [
          prisma.transactionAgreement.deleteMany({ where: { transactionId: payment.transactionId } }),
          ...verifiedMessages,
        ]
      : []),
    prisma.conversation.update({
      where: { id: tx.conversationId },
      data: { updatedAt: new Date(now.getTime() + 20) },
    }),
  ];

  return prisma.$transaction(ops);
}
