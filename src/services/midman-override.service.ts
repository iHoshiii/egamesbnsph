import "server-only";
import { prisma } from "@/lib/prisma";
import { invalidateListingsCache } from "@/lib/redis";
import { encodeChatImageMessage } from "@/lib/utils/chat-image";
import { extractOwnedChatImagePath } from "@/lib/utils/chat-storage-path";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { calculatePaymentBreakdown } from "@/lib/utils/midman-fee";
import { isSurrenderBlockingProgress } from "@/lib/utils/surrender-flow";
import { parseSwapFlowState, serializeSwapFlowState } from "@/lib/utils/swap-flow";
import { GHOST_OVERRIDE_HOURS, HOUR_MS } from "@/lib/utils/transaction-timers";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";
import { purgeListingMedia } from "./listing-media-cleanup.service";
import { verifyStorageObjectExists } from "./storage-verify.service";

async function moveOverrideToPayout(params: {
  transactionId: string;
  conversationId: string;
  midmanUserId: string;
  proofMsg: string;
  systemBody: string;
  eventSummary: string;
  now: Date;
}) {
  const after = new Date(params.now.getTime() + 10);
  await prisma.$transaction([
    prisma.transaction.update({
      where: { id: params.transactionId },
      data: { status: "FULFILLMENT_PENDING", fulfillmentNotes: null, buyerConfirmedAt: params.now, updatedAt: params.now },
    }),
    prisma.transactionEvent.create({
      data: { transactionId: params.transactionId, actorId: params.midmanUserId, eventType: "MIDMAN_GHOST_OVERRIDE", summary: params.eventSummary },
    }),
    prisma.message.create({ data: { conversationId: params.conversationId, senderId: params.midmanUserId, body: params.proofMsg, createdAt: params.now } }),
    prisma.message.create({ data: { conversationId: params.conversationId, senderId: params.midmanUserId, body: params.systemBody, createdAt: after } }),
    prisma.conversation.update({ where: { id: params.conversationId }, data: { updatedAt: after } }),
  ]);
}

// Allows Midman to advance a ghosted confirmation step after 24h with verified proof (blocked if Disputed)
export async function midmanForceReleaseGhosted(
  transactionId: string,
  midmanUserId: string,
  reason: string,
  proofUrl: string,
) {
  const cleanReason = reason.trim();
  if (cleanReason.length < 10) {
    throw new Error("Please explain why you are forcing release (at least 10 characters).");
  }
  const objectPath = extractOwnedChatImagePath(proofUrl, midmanUserId);
  await verifyStorageObjectExists("chat-images", objectPath);

  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      listing: { select: { priceCentavos: true } },
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
      midmanProfile: { select: { id: true, userId: true, displayName: true } },
      agreements: { select: { userId: true } },
    },
  });

  if (!record || record.midmanProfile.userId !== midmanUserId) {
    throw new Error("Only the assigned midman can perform a 24-hour override.");
  }
  if (record.status !== "PAYMENT_VERIFIED") {
    throw new Error("Override is only allowed during active handoff and is blocked on disputed deals.");
  }
  if (isSurrenderBlockingProgress(record.surrenderStage)) {
    throw new Error("Complete info surrender before overriding handoff.");
  }
  if (Date.now() - record.updatedAt.getTime() < GHOST_OVERRIDE_HOURS * HOUR_MS) {
    throw new Error(`Wait the full ${GHOST_OVERRIDE_HOURS} hours of inactivity before forcing release.`);
  }

  const mmName = record.midmanProfile.displayName;
  const sellerName = record.seller.profile?.displayName ?? record.seller.profile?.username ?? "Seller";
  const buyerName = record.buyer.profile?.displayName ?? record.buyer.profile?.username ?? "Buyer";
  const now = new Date();
  const payout = calculatePaymentBreakdown({
    itemPriceCentavos: record.agreedAmountCentavos ?? record.listing.priceCentavos,
    midmanFeeCentavos: record.midmanFeeCentavos ?? 0,
    feePayer: record.feePayer,
    sellerFeeMode: record.sellerFeeMode,
  }).sellerPayoutCentavos;
  const proofMsg = encodeChatImageMessage(proofUrl, `24h Override Proof by @${mmName}: ${cleanReason}`);

  if (record.transactionType === "DIRECT_BUY") {
    const sellerDone = record.agreements.some((a) => a.userId === record.sellerId);
    const buyerDone = record.agreements.some((a) => a.userId === record.buyerId);
    if (!sellerDone || buyerDone) {
      throw new Error("Override is only available when the seller marked done and the buyer is unresponsive.");
    }
    await moveOverrideToPayout({
      transactionId, conversationId: record.conversationId, midmanUserId, proofMsg, now,
      eventSummary: `Midman forced release after 24h buyer silence. Reason: ${cleanReason}`,
      systemBody: `${SYSTEM_MESSAGE_PREFIX}@${mmName} verified handoff proof after 24h with no response from @${buyerName}. @${sellerName}, please submit your payout details below for ${formatPhpFromCentavos(payout)}.`,
    });
    return { ok: true, completed: false };
  }

  const state = parseSwapFlowState(record.fulfillmentNotes, record.transactionType, record.buyerId, record.sellerId);
  const nameOf = (uid: string | null) => (uid === record.buyerId ? buyerName : uid === record.sellerId ? sellerName : "Trader");
  const after = new Date(now.getTime() + 10);

  if (state.step === "T1_CONFIRM") {
    const nextState = { ...state, step: "T2_EMAIL" as const };
    const t2Name = nameOf(state.trader2Id);
    await prisma.$transaction([
      prisma.transaction.update({ where: { id: transactionId }, data: { fulfillmentNotes: serializeSwapFlowState(nextState), updatedAt: now } }),
      prisma.transactionEvent.create({ data: { transactionId, actorId: midmanUserId, eventType: "MIDMAN_GHOST_OVERRIDE", summary: `Midman overrode T1_CONFIRM after 24h silence. Reason: ${cleanReason}` } }),
      prisma.message.create({ data: { conversationId: record.conversationId, senderId: midmanUserId, body: proofMsg, createdAt: now } }),
      prisma.message.create({ data: { conversationId: record.conversationId, senderId: midmanUserId, body: `${SYSTEM_MESSAGE_PREFIX}@${mmName} verified handoff proof after 24h of inactivity. @${t2Name}, please send your email address below so @${mmName} can release the held account to you.`, createdAt: after } }),
      prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: after } }),
    ]);
    return { ok: true, completed: false };
  }

  if (state.step !== "T2_CONFIRM") {
    throw new Error("Override is only available when waiting on a trader to confirm account receipt.");
  }

  if (record.transactionType === "ACCOUNT_SWAP" || payout <= 0) {
    await prisma.$transaction([
      prisma.transaction.update({ where: { id: transactionId }, data: { status: "COMPLETED", buyerConfirmedAt: now, completedAt: now } }),
      prisma.listing.update({ where: { id: record.listingId }, data: { status: "SOLD" } }),
      prisma.midmanProfile.update({ where: { id: record.midmanProfile.id }, data: { completedCount: { increment: 1 } } }),
      prisma.transactionQueue.updateMany({ where: { transactionId }, data: { status: "COMPLETED" } }),
      prisma.transactionEvent.create({ data: { transactionId, actorId: midmanUserId, eventType: "MIDMAN_GHOST_OVERRIDE", summary: `Midman completed swap after 24h silence. Reason: ${cleanReason}` } }),
      prisma.message.create({ data: { conversationId: record.conversationId, senderId: midmanUserId, body: proofMsg, createdAt: now } }),
      prisma.message.create({ data: { conversationId: record.conversationId, senderId: midmanUserId, body: `${SYSTEM_MESSAGE_PREFIX}@${mmName} verified account release proof after 24h of inactivity. Transaction completed.`, createdAt: after } }),
      prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: after } }),
    ]);
    void purgeListingMedia(record.listingId);
    await invalidateListingsCache();
    return { ok: true, completed: true };
  }

  await moveOverrideToPayout({
    transactionId, conversationId: record.conversationId, midmanUserId, proofMsg, now,
    eventSummary: `Midman moved Swap+Cash to payout after 24h silence. Reason: ${cleanReason}`,
    systemBody: `${SYSTEM_MESSAGE_PREFIX}@${mmName} verified release proof after 24h of inactivity. @${sellerName}, please submit your payout details below for ${formatPhpFromCentavos(payout)}.`,
  });
  return { ok: true, completed: false };
}
