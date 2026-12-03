import "server-only";
import { prisma } from "@/lib/prisma";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { calculatePaymentBreakdown } from "@/lib/utils/midman-fee";
import { isSurrenderBlockingProgress } from "@/lib/utils/surrender-flow";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";
import { purgeListingMedia } from "./listing-media-cleanup.service";
import { lockTransactionRow } from "./transaction-lock";

export async function markTransactionDone(transactionId: string, userId: string) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      listing: { select: { priceCentavos: true } },
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
      midmanProfile: { select: { id: true, userId: true, displayName: true } },
    },
  });
  if (!record || record.status !== "PAYMENT_VERIFIED") {
    throw new Error("Transaction can only be marked done after payment verification.");
  }
  if (record.transactionType !== "DIRECT_BUY") {
    throw new Error("Swap transactions must use the swap confirmation flow.");
  }
  if (isSurrenderBlockingProgress(record.surrenderStage)) {
    throw new Error("Complete the info surrender step before marking the transaction done.");
  }
  if (record.buyerId !== userId && record.sellerId !== userId) {
    throw new Error("Only the buyer or seller can mark the transaction done.");
  }

  const isBuyer = record.buyerId === userId;
  const buyerName = record.buyer.profile?.displayName ?? record.buyer.profile?.username ?? "Buyer";
  const sellerName = record.seller.profile?.displayName ?? record.seller.profile?.username ?? "Seller";
  const actorName = isBuyer ? buyerName : sellerName;
  const otherName = isBuyer ? sellerName : buyerName;
  const payout = calculatePaymentBreakdown({
    itemPriceCentavos: record.agreedAmountCentavos ?? record.listing.priceCentavos,
    midmanFeeCentavos: record.midmanFeeCentavos ?? 0,
    feePayer: record.feePayer,
    sellerFeeMode: record.sellerFeeMode,
  }).sellerPayoutCentavos;

  return prisma.$transaction(async (tx) => {
    await lockTransactionRow(tx, transactionId);
    const fresh = await tx.transaction.findUnique({ where: { id: transactionId }, select: { status: true } });
    if (!fresh || fresh.status !== "PAYMENT_VERIFIED") {
      return { completed: fresh?.status === "COMPLETED", awaitingPayout: fresh?.status === "FULFILLMENT_PENDING", count: 2 };
    }

    await tx.transactionAgreement.upsert({
      where: { transactionId_userId: { transactionId, userId } },
      create: { transactionId, userId },
      update: { approvedAt: new Date() },
    });
    const count = await tx.transactionAgreement.count({ where: { transactionId } });
    const now = new Date();

    if (count < 2) {
      await tx.transaction.update({ where: { id: transactionId }, data: { updatedAt: now } });
      await tx.message.create({
        data: {
          conversationId: record.conversationId,
          senderId: record.midmanProfile.userId,
          body: `${SYSTEM_MESSAGE_PREFIX}${actorName} marked the transaction as done (1/2). Waiting for @${otherName} to confirm.`,
        },
      });
      await tx.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: now } });
      return { completed: false, awaitingPayout: false, count };
    }

    if (record.transactionType === "ACCOUNT_SWAP" || payout <= 0) {
      await tx.transaction.update({ where: { id: transactionId }, data: { status: "COMPLETED", buyerConfirmedAt: now, completedAt: now } });
      await tx.listing.update({ where: { id: record.listingId }, data: { status: "SOLD" } });
      await tx.midmanProfile.update({ where: { id: record.midmanProfile.id }, data: { completedCount: { increment: 1 } } });
      await tx.transactionQueue.updateMany({ where: { transactionId }, data: { status: "COMPLETED" } });
      await tx.transactionEvent.create({ data: { transactionId, actorId: userId, eventType: "TRANSACTION_COMPLETED", summary: "Both parties confirmed swap done. Transaction completed." } });
      await tx.message.create({ data: { conversationId: record.conversationId, senderId: record.midmanProfile.userId, body: `${SYSTEM_MESSAGE_PREFIX}Both parties confirmed the account swap! Transaction completed. Both parties can now leave a review.`, createdAt: now } });
      await tx.message.create({ data: { conversationId: record.conversationId, senderId: record.midmanProfile.userId, body: `Thank you for trusting ${record.midmanProfile.displayName} and egamesbnsph! Consider rating and leaving a comment here: /midmen/${record.midmanProfile.id}#vouches`, createdAt: new Date(now.getTime() + 10) } });
      await tx.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date(now.getTime() + 10) } });
      void purgeListingMedia(record.listingId);
      return { completed: true, awaitingPayout: false, count };
    }

    await tx.transaction.update({
      where: { id: transactionId },
      data: { status: "FULFILLMENT_PENDING", fulfillmentNotes: null, buyerConfirmedAt: now },
    });
    await tx.transactionEvent.create({
      data: {
        transactionId,
        actorId: userId,
        eventType: "BOTH_CONFIRMED_DONE",
        summary: "Both buyer and seller confirmed transaction done. Waiting for seller payout details.",
      },
    });
    await tx.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: record.midmanProfile.userId,
        body: `Both parties confirmed!\n@${sellerName}, please fill out your payment details below so I can send your ${formatPhpFromCentavos(payout)}.`,
      },
    });
    await tx.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: now } });
    return { completed: false, awaitingPayout: true, count };
  });
}

export async function confirmSellerPayoutReceived(transactionId: string, sellerId: string) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      midmanProfile: { select: { userId: true, displayName: true } },
    },
  });
  let hasReceipt = false;
  if (record?.fulfillmentNotes) {
    try { hasReceipt = Boolean((JSON.parse(record.fulfillmentNotes) as { payoutReceiptUrl?: string }).payoutReceiptUrl); } catch { hasReceipt = false; }
  }
  if (!record || record.sellerId !== sellerId || record.status !== "FULFILLMENT_PENDING" || !hasReceipt) {
    throw new Error("Payout confirmation is only available after the midman sends the receipt.");
  }

  const vouchLink = `/midmen/${record.midmanProfileId}#vouches`;
  const now = new Date();

  const result = await prisma.$transaction([
    prisma.transaction.update({ where: { id: transactionId }, data: { status: "COMPLETED", completedAt: now } }),
    prisma.listing.update({ where: { id: record.listingId }, data: { status: "SOLD" } }),
    prisma.transactionQueue.updateMany({ where: { transactionId }, data: { status: "COMPLETED" } }),
    prisma.midmanProfile.update({ where: { id: record.midmanProfileId }, data: { completedCount: { increment: 1 } } }),
    prisma.transactionEvent.create({
      data: { transactionId, actorId: sellerId, eventType: "COMPLETED", summary: "Seller confirmed payout received. Transaction completed." },
    }),
    prisma.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: record.midmanProfile.userId,
        body: `${SYSTEM_MESSAGE_PREFIX}Seller confirmed payment received! Transaction completed. Both parties can now leave a review.`,
        createdAt: now,
      },
    }),
    prisma.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: record.midmanProfile.userId,
        body: `Thank you for trusting ${record.midmanProfile.displayName} and egamesbnsph! Consider rating and leaving a comment here: ${vouchLink}`,
        createdAt: new Date(now.getTime() + 10),
      },
    }),
    prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: now } }),
  ]);

  await purgeListingMedia(record.listingId);
  return result;
}
