import "server-only";
import { prisma } from "@/lib/prisma";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatFeePayerLabel } from "@/lib/utils/midman-fee";
import { buildPaymentStartMessage } from "@/lib/utils/transaction-messages";
import {
  evaluateFeeVotes,
  parseFeeVotes,
  type FeeVoteChoice,
} from "@/lib/utils/setup-votes";
import { lockTransactionRow } from "./transaction-lock";

export async function acknowledgeTransactionFlow(transactionId: string, userId: string) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { midmanProfile: { select: { userId: true } } },
  });

  if (!record) throw new Error("Transaction not found.");
  if (record.setupStage !== "ACKNOWLEDGE_FLOW") {
    return { advanced: false, count: 2 };
  }
  if (record.buyerId !== userId && record.sellerId !== userId) {
    throw new Error("Only the buyer or seller can confirm the transaction flow.");
  }

  const feeLabel = formatPhpFromCentavos(record.midmanFeeCentavos ?? 0);

  return prisma.$transaction(async (tx) => {
    await lockTransactionRow(tx, transactionId);
    const fresh = await tx.transaction.findUnique({ where: { id: transactionId }, select: { setupStage: true } });
    if (!fresh || fresh.setupStage !== "ACKNOWLEDGE_FLOW") {
      return { advanced: true, count: 2 };
    }

    await tx.transactionAgreement.upsert({
      where: { transactionId_userId: { transactionId, userId } },
      create: { transactionId, userId },
      update: { approvedAt: new Date() },
    });
    const count = await tx.transactionAgreement.count({ where: { transactionId } });

    if (count < 2) {
      await tx.transaction.update({ where: { id: transactionId }, data: { updatedAt: new Date() } });
      return { advanced: false, count };
    }

    const updated = await tx.transaction.updateMany({
      where: { id: transactionId, setupStage: "ACKNOWLEDGE_FLOW" },
      data: { setupStage: "FEE_PAYER_VOTE", feeVotes: {} },
    });
    if (updated.count === 0) return { advanced: true, count: 2 };

    await tx.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: record.midmanProfile.userId,
        body: `Both parties confirmed!\n**Who will pay the midman fee (${feeLabel})?**\nBoth parties must choose the same option below.`,
      },
    });
    await tx.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date() } });
    await tx.transactionEvent.create({
      data: { transactionId, actorId: userId, eventType: "FLOW_ACKNOWLEDGED", summary: "Both buyer and seller confirmed the transaction process (2/2)." },
    });
    return { advanced: true, count: 2 };
  });
}

export async function voteTransactionFeePayer(
  transactionId: string,
  userId: string,
  choice: FeeVoteChoice,
) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
      midmanProfile: { select: { userId: true, paymentMethods: { where: { isActive: true } } } },
    },
  });

  if (!record) throw new Error("Transaction not found.");
  if (record.setupStage !== "FEE_PAYER_VOTE") throw new Error("Fee payer voting is not active.");
  if (record.buyerId !== userId && record.sellerId !== userId) {
    throw new Error("Only the buyer or seller can vote on the midman fee.");
  }

  const bName = record.buyer.profile?.displayName ?? record.buyer.profile?.username ?? "Buyer";
  const sName = record.seller.profile?.displayName ?? record.seller.profile?.username ?? "Seller";

  return prisma.$transaction(async (tx) => {
    await lockTransactionRow(tx, transactionId);
    const fresh = await tx.transaction.findUnique({ where: { id: transactionId }, select: { setupStage: true, feeVotes: true } });
    if (!fresh || fresh.setupStage !== "FEE_PAYER_VOTE") {
      return { advanced: true, votedCount: 2, conflict: false };
    }

    const nextVotes = { ...parseFeeVotes(fresh.feeVotes), [userId]: choice };
    const result = evaluateFeeVotes(nextVotes, [record.buyerId, record.sellerId]);

    if (!result.agreed || !result.feePayer) {
      await tx.transaction.update({ where: { id: transactionId }, data: { feeVotes: nextVotes } });
      return { advanced: false, votedCount: result.votedCount, conflict: result.conflict };
    }

    const label = formatFeePayerLabel(result.feePayer, result.sellerFeeMode);
    const startMsg = buildPaymentStartMessage({
      buyerName: bName,
      sellerName: sName,
      itemPriceCentavos: record.agreedAmountCentavos ?? 0,
      midmanFeeCentavos: record.midmanFeeCentavos ?? 0,
      feePayer: result.feePayer,
      sellerFeeMode: result.sellerFeeMode,
      methods: record.midmanProfile.paymentMethods,
    });

    await tx.transaction.update({
      where: { id: transactionId },
      data: {
        feePayer: result.feePayer,
        sellerFeeMode: result.sellerFeeMode,
        feeVotes: nextVotes,
        setupStage: "STARTED",
        status: "PAYMENT_PENDING",
        termsNotes: record.termsNotes ?? label,
      },
    });
    await tx.message.create({ data: { conversationId: record.conversationId, senderId: record.midmanProfile.userId, body: startMsg } });
    await tx.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date() } });
    await tx.transactionEvent.create({
      data: { transactionId, actorId: userId, eventType: "FEE_PAYER_CONFIRMED", summary: `Fee payer confirmed (2/2): ${label}. Payment opened.` },
    });
    return { advanced: true, votedCount: 2, conflict: false };
  });
}

export async function deleteCancelledTransaction(transactionId: string, userId: string) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { midmanProfile: { select: { userId: true } } },
  });

  if (!record) return { ok: true };
  if (record.midmanProfile.userId !== userId) {
    throw new Error("Only the assigned midman can delete a declined transaction room.");
  }
  if (record.status !== "CANCELLED") {
    throw new Error("Only declined or cancelled transactions can be deleted.");
  }

  await prisma.$transaction([
    prisma.transaction.delete({ where: { id: transactionId } }),
    prisma.conversation.delete({ where: { id: record.conversationId } }),
  ]);
  return { ok: true };
}
