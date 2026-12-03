import "server-only";
import { prisma } from "@/lib/prisma";
import { encodeChatImageMessage } from "@/lib/utils/chat-image";
import { extractOwnedChatImagePath } from "@/lib/utils/chat-storage-path";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";
import { verifyStorageObjectExists } from "./storage-verify.service";

export type MidmanStopOutcome = "SCAM" | "CANCELLED";

export async function midmanStopTransaction(
  transactionId: string,
  midmanUserId: string,
  outcome: MidmanStopOutcome,
  suspectedUserId?: string,
  note = "",
  proofUrl?: string,
) {
  const cleanNote = note.trim();
  if (cleanNote.length < 10) {
    throw new Error("Please explain the reason for stopping this transaction (at least 10 characters).");
  }

  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      listing: { select: { id: true, title: true } },
      midmanProfile: { select: { id: true, userId: true, displayName: true } },
      proposal: { select: { id: true, conversationId: true } },
    },
  });

  if (!record || record.midmanProfile.userId !== midmanUserId) {
    throw new Error("Only the assigned midman can stop this transaction.");
  }
  if (["MIDMAN_ASSIGNED", "COMPLETED", "CANCELLED", "DISPUTED"].includes(record.status)) {
    throw new Error("This transaction can no longer be stopped by the midman.");
  }
  if (suspectedUserId && suspectedUserId !== record.buyerId && suspectedUserId !== record.sellerId) {
    throw new Error("Selected user is not part of this transaction.");
  }

  // Require proof screenshot when cancelling after real funds were already verified
  const requiresProof = ["PAYMENT_VERIFIED", "FULFILLMENT_PENDING"].includes(record.status);
  if (requiresProof && !proofUrl) {
    throw new Error("Upload refund or evidence proof before stopping a payment-verified transaction.");
  }
  if (proofUrl) {
    const objectPath = extractOwnedChatImagePath(proofUrl, midmanUserId);
    await verifyStorageObjectExists("chat-images", objectPath);
  }

  const now = new Date();
  const mmName = record.midmanProfile.displayName;
  const isScam = outcome === "SCAM";
  const reasonSuffix = ` Reason: ${cleanNote}`;
  const txRoomBody = isScam
    ? `${SYSTEM_MESSAGE_PREFIX}@${mmName} marked this transaction as Scam and stopped the deal.${reasonSuffix} Returning buyer and seller to direct chat.`
    : `${SYSTEM_MESSAGE_PREFIX}@${mmName} cancelled this transaction and stopped the deal.${reasonSuffix} Returning buyer and seller to direct chat.`;
  const directChatBody = isScam
    ? `${SYSTEM_MESSAGE_PREFIX}@${mmName} marked the transaction as Scam and ended the deal.${reasonSuffix} Your direct chat is open again.`
    : `${SYSTEM_MESSAGE_PREFIX}@${mmName} cancelled the transaction.${reasonSuffix} Your direct chat is open again.`;
  const eventSummary = isScam
    ? `@${mmName} marked this transaction as Scam.${reasonSuffix}`
    : `@${mmName} cancelled this transaction.${reasonSuffix}`;

  await prisma.$transaction(async (tx) => {
    await tx.transaction.update({ where: { id: transactionId }, data: { status: "CANCELLED" } });
    await tx.transactionQueue.updateMany({ where: { transactionId }, data: { status: "REMOVED" } });
    await tx.listing.updateMany({ where: { id: record.listingId, status: "RESERVED" }, data: { status: "ACTIVE" } });
    await tx.transactionProposal.updateMany({ where: { id: record.proposalId, status: "ACCEPTED" }, data: { status: "REJECTED" } });
    await tx.message.create({ data: { conversationId: record.conversationId, senderId: midmanUserId, body: txRoomBody, createdAt: now } });
    if (proofUrl) {
      await tx.message.create({
        data: {
          conversationId: record.conversationId,
          senderId: midmanUserId,
          body: encodeChatImageMessage(proofUrl, `Proof attached by @${mmName}: ${cleanNote}`),
          createdAt: new Date(now.getTime() + 10),
        },
      });
    }
    await tx.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date(now.getTime() + 10) } });
    if (record.proposal?.conversationId) {
      await tx.message.create({ data: { conversationId: record.proposal.conversationId, senderId: midmanUserId, body: directChatBody } });
      await tx.conversation.update({ where: { id: record.proposal.conversationId }, data: { updatedAt: now } });
    }
    await tx.transactionEvent.create({
      data: {
        transactionId,
        actorId: midmanUserId,
        eventType: isScam ? "TRANSACTION_MARKED_SCAM" : "TRANSACTION_CANCELLED_BY_MIDMAN",
        summary: eventSummary,
      },
    });
    if (isScam && suspectedUserId) {
      await tx.report.create({
        data: {
          reporterId: midmanUserId,
          targetType: "USER",
          targetId: suspectedUserId,
          transactionId,
          reason: `[Deal ${transactionId.slice(0, 8)}: ${record.listing.title}] Marked as Scam.${reasonSuffix}`,
          status: "OPEN",
        },
      });
    }
  });

  return { ok: true, outcome };
}

export async function deleteCancelledTransaction(transactionId: string, userId: string) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      midmanProfile: { select: { userId: true } },
      payments: { select: { id: true }, take: 1 },
      reports: { select: { id: true }, take: 1 },
      events: { where: { eventType: "MIDMAN_DECLINED" }, select: { id: true }, take: 1 },
    },
  });
  if (!record) return { ok: true };
  if (record.midmanProfile.userId !== userId) {
    throw new Error("Only the assigned midman can delete a declined transaction room.");
  }
  if (record.status !== "CANCELLED") {
    throw new Error("Only declined transactions can be deleted.");
  }
  // Keep any deal that moved past initial decline or had payments/reports as permanent audit evidence
  if (record.events.length === 0 || record.payments.length > 0 || record.reports.length > 0) {
    throw new Error("Stopped or paid transactions cannot be deleted so audit proof is preserved.");
  }
  await prisma.$transaction([
    prisma.transaction.delete({ where: { id: transactionId } }),
    prisma.conversation.delete({ where: { id: record.conversationId } }),
  ]);
  return { ok: true };
}
