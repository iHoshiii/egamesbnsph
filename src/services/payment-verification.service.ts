import "server-only";
import { prisma } from "@/lib/prisma";
import { createInitialSwapFlow, serializeSwapFlowState } from "@/lib/utils/swap-flow";
import { calculatePaymentBreakdown } from "@/lib/utils/midman-fee";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";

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
          listing: { select: { priceCentavos: true } },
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
  const bd = calculatePaymentBreakdown({
    itemPriceCentavos:
      tx.transactionType === "ACCOUNT_SWAP" ? 0 : (tx.agreedAmountCentavos ?? tx.listing.priceCentavos),
    midmanFeeCentavos: tx.midmanFeeCentavos ?? 0,
    feePayer: tx.feePayer,
    sellerFeeMode: tx.sellerFeeMode,
  });
  const needsEscrow = bd.buyerTotalCentavos > 0;
  const needsSellerFee = bd.sellerFeeDueCentavos > 0;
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
      ? `Payment from @${payerName} has been verified and is now on hold.`
      : `Payment from @${payerName} has been rejected${notes ? `: ${notes}` : "."}`;

  const now = new Date();
  const verifiedHeader = needsEscrow && needsSellerFee ? "All payments verified!" : `Payment from @${payerName} verified!`;
  const verifiedMessages =
    nextTxStatus !== "PAYMENT_VERIFIED"
      ? []
      : [
          prisma.message.create({
            data: {
              conversationId: tx.conversationId,
              senderId: midmanUserId,
              body: isSwap
                ? `${SYSTEM_MESSAGE_PREFIX}${verifiedHeader} Both parties must now vote below on who will surrender verification info privately to @${midmanName} before proceeding.`
                : `${SYSTEM_MESSAGE_PREFIX}${verifiedHeader} Both parties must now vote below on whether @${sellerName} will surrender verification info privately to @${midmanName} before releasing the account.`,
              createdAt: new Date(now.getTime() + 10),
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
      data: {
        status: nextTxStatus,
        ...(swapNotes !== undefined ? { fulfillmentNotes: swapNotes } : {}),
        ...(nextTxStatus === "PAYMENT_VERIFIED"
          ? { surrenderStage: "PENDING_VOTE", surrenderVotes: {}, surrenderRequiredUserIds: [] }
          : {}),
      },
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
