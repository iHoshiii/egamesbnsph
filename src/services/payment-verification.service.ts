import "server-only";
import { prisma } from "@/lib/prisma";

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
          midmanProfile: { select: { userId: true } },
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
  const needsSellerFee = tx.feePayer === "SELLER" && tx.sellerFeeMode === "PAY_DIRECT";
  const updatedPayments = tx.payments.map((p) =>
    p.id === paymentId ? { ...p, status: decision } : p,
  );
  const escrowVerified = updatedPayments.some((p) => p.purpose === "ESCROW" && p.status === "VERIFIED");
  const sellerFeeVerified =
    !needsSellerFee ||
    updatedPayments.some((p) => p.purpose === "SELLER_FEE" && p.status === "VERIFIED");

  const nextTxStatus =
    decision === "REJECTED"
      ? "PAYMENT_PENDING"
      : escrowVerified && sellerFeeVerified
        ? "PAYMENT_VERIFIED"
        : "PAYMENT_SUBMITTED";

  const label = payment.purpose === "SELLER_FEE" ? "seller midman fee payment" : "payment receipt";
  const summary =
    decision === "VERIFIED"
      ? `Midman verified ${label}.`
      : `Midman rejected ${label}${notes ? `: ${notes}` : "."}`;

  return prisma.$transaction([
    prisma.payment.update({ where: { id: paymentId }, data: { status: decision } }),
    prisma.paymentVerification.create({
      data: { paymentId, midmanUserId, decision, notes: notes ?? null },
    }),
    prisma.transaction.update({
      where: { id: payment.transactionId },
      data: { status: nextTxStatus },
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
      },
    }),
    prisma.conversation.update({
      where: { id: tx.conversationId },
      data: { updatedAt: new Date() },
    }),
  ]);
}
