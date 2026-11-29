import "server-only";
import { prisma } from "@/lib/prisma";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatFeePayerLabel } from "@/lib/utils/midman-fee";
import { buildPaymentStartMessage } from "@/lib/utils/transaction-messages";
import {
  evaluateFeeVotes,
  evaluateRoleVotes,
  parseFeeVotes,
  parseRoleVotes,
  type FeeVoteChoice,
  type RoleVoteChoice,
} from "@/lib/utils/setup-votes";

export async function voteTransactionRole(
  transactionId: string,
  userId: string,
  role: RoleVoteChoice,
) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      buyer: { select: { id: true, profile: { select: { displayName: true, username: true } } } },
      seller: { select: { id: true, profile: { select: { displayName: true, username: true } } } },
      midmanProfile: { select: { userId: true } },
    },
  });

  if (!record) throw new Error("Transaction not found.");
  if (record.setupStage !== "ROLE_VOTE") throw new Error("Role voting is not active.");
  if (record.buyerId !== userId && record.sellerId !== userId) {
    throw new Error("Only the buyer or seller can vote on roles.");
  }

  const currentVotes = parseRoleVotes(record.roleVotes);
  const otherId = record.buyerId === userId ? record.sellerId : record.buyerId;
  if (currentVotes[otherId] === role) {
    throw new Error("The other party already selected this role.");
  }

  const nextVotes = { ...currentVotes, [userId]: role };
  const result = evaluateRoleVotes(nextVotes, [record.buyerId, record.sellerId]);

  if (!result.agreed || !result.buyerId || !result.sellerId) {
    await prisma.transaction.update({ where: { id: transactionId }, data: { roleVotes: nextVotes } });
    return { advanced: false, votedCount: result.votedCount, conflict: result.conflict };
  }

  const nameOf = (uid: string) => {
    const u = uid === record.buyer.id ? record.buyer : record.seller;
    return u.profile?.displayName ?? u.profile?.username ?? "User";
  };
  const feeLabel = formatPhpFromCentavos(record.midmanFeeCentavos ?? 0);

  await prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data: { buyerId: result.buyerId, sellerId: result.sellerId, roleVotes: nextVotes, feeVotes: {}, setupStage: "FEE_PAYER_VOTE" },
    }),
    prisma.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: record.midmanProfile.userId,
        body: `Roles confirmed (2/2): ${nameOf(result.buyerId)} is Buyer and ${nameOf(result.sellerId)} is Seller. Step 2: Who will pay the midman fee (${feeLabel})? Both parties must choose the same option (2/2).`,
      },
    }),
    prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date() } }),
    prisma.transactionEvent.create({
      data: { transactionId, actorId: userId, eventType: "ROLES_CONFIRMED", summary: `Buyer (${nameOf(result.buyerId)}) and Seller (${nameOf(result.sellerId)}) roles confirmed (2/2).` },
    }),
  ]);
  return { advanced: true, votedCount: 2, conflict: false };
}

export async function voteTransactionFeePayer(
  transactionId: string,
  userId: string,
  choice: FeeVoteChoice,
) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { midmanProfile: { select: { userId: true } } },
  });

  if (!record) throw new Error("Transaction not found.");
  if (record.setupStage !== "FEE_PAYER_VOTE") throw new Error("Fee payer voting is not active.");
  if (record.buyerId !== userId && record.sellerId !== userId) {
    throw new Error("Only the buyer or seller can vote on the midman fee.");
  }

  const nextVotes = { ...parseFeeVotes(record.feeVotes), [userId]: choice };
  const result = evaluateFeeVotes(nextVotes, [record.buyerId, record.sellerId]);

  if (!result.agreed || !result.feePayer) {
    await prisma.transaction.update({ where: { id: transactionId }, data: { feeVotes: nextVotes } });
    return { advanced: false, votedCount: result.votedCount, conflict: result.conflict };
  }

  const label = formatFeePayerLabel(result.feePayer, result.sellerFeeMode);
  await prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data: { feePayer: result.feePayer, sellerFeeMode: result.sellerFeeMode, feeVotes: nextVotes, setupStage: "READY_TO_PROCEED" },
    }),
    prisma.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: record.midmanProfile.userId,
        body: `Fee arrangement confirmed (2/2): ${label}. Click Proceed above to begin the transaction.`,
      },
    }),
    prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date() } }),
    prisma.transactionEvent.create({
      data: { transactionId, actorId: userId, eventType: "FEE_PAYER_CONFIRMED", summary: `Fee payer confirmed (2/2): ${label}.` },
    }),
  ]);
  return { advanced: true, votedCount: 2, conflict: false };
}

export async function proceedTransactionSetup(transactionId: string, userId: string) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
      midmanProfile: { select: { userId: true, paymentMethods: { where: { isActive: true } } } },
    },
  });

  if (!record) throw new Error("Transaction not found.");
  if (record.buyerId !== userId && record.sellerId !== userId) {
    throw new Error("Only the buyer or seller can start the transaction.");
  }

  const bName = record.buyer.profile?.displayName ?? record.buyer.profile?.username ?? "Buyer";
  const sName = record.seller.profile?.displayName ?? record.seller.profile?.username ?? "Seller";
  const startMsg = buildPaymentStartMessage({
    buyerName: bName,
    sellerName: sName,
    itemPriceCentavos: record.agreedAmountCentavos ?? 0,
    midmanFeeCentavos: record.midmanFeeCentavos ?? 0,
    feePayer: record.feePayer,
    sellerFeeMode: record.sellerFeeMode,
    methods: record.midmanProfile.paymentMethods,
  });

  await prisma.$transaction(async (tx) => {
    const updated = await tx.transaction.updateMany({
      where: { id: transactionId, setupStage: "READY_TO_PROCEED" },
      data: { setupStage: "STARTED", status: "PAYMENT_PENDING", termsNotes: record.termsNotes ?? formatFeePayerLabel(record.feePayer, record.sellerFeeMode) },
    });
    if (updated.count === 0) return;

    await tx.message.create({ data: { conversationId: record.conversationId, senderId: record.midmanProfile.userId, body: startMsg } });
    await tx.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date() } });
    await tx.transactionEvent.create({ data: { transactionId, actorId: userId, eventType: "TRANSACTION_STARTED", summary: "Transaction started and opened for payment." } });
  });
  return { ok: true };
}
