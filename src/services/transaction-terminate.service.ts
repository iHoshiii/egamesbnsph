import "server-only";
import { prisma } from "@/lib/prisma";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";

export type MidmanStopOutcome = "SCAM" | "CANCELLED";

export async function midmanStopTransaction(
  transactionId: string,
  midmanUserId: string,
  outcome: MidmanStopOutcome,
  suspectedUserId?: string,
  note = "",
) {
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
  if (["MIDMAN_ASSIGNED", "COMPLETED", "CANCELLED"].includes(record.status)) {
    throw new Error("This transaction can no longer be stopped.");
  }
  if (suspectedUserId && suspectedUserId !== record.buyerId && suspectedUserId !== record.sellerId) {
    throw new Error("Selected user is not part of this transaction.");
  }

  const now = new Date();
  const mmName = record.midmanProfile.displayName;
  const isScam = outcome === "SCAM";
  const reasonSuffix = note ? ` Note: ${note}` : "";
  const txRoomBody = isScam
    ? `${SYSTEM_MESSAGE_PREFIX}@${mmName} marked this transaction as Scam and stopped the deal.${reasonSuffix} Returning buyer and seller to direct chat.`
    : `${SYSTEM_MESSAGE_PREFIX}@${mmName} cancelled this transaction and stopped the deal.${reasonSuffix} Returning buyer and seller to direct chat.`;
  const directChatBody = isScam
    ? `${SYSTEM_MESSAGE_PREFIX}@${mmName} marked the transaction as Scam and ended the deal.${reasonSuffix} Your direct chat is open again.`
    : `${SYSTEM_MESSAGE_PREFIX}@${mmName} cancelled the transaction.${reasonSuffix} Your direct chat is open again.`;
  const eventSummary = isScam
    ? `@${mmName} marked this transaction as Scam.`
    : `@${mmName} cancelled this transaction.`;

  await prisma.$transaction(async (tx) => {
    await tx.transaction.update({
      where: { id: transactionId },
      data: { status: "CANCELLED" },
    });
    await tx.transactionQueue.updateMany({
      where: { transactionId },
      data: { status: "REMOVED" },
    });
    await tx.listing.updateMany({
      where: { id: record.listingId, status: "RESERVED" },
      data: { status: "ACTIVE" },
    });
    await tx.transactionProposal.updateMany({
      where: { id: record.proposalId, status: "ACCEPTED" },
      data: { status: "REJECTED" },
    });
    await tx.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: midmanUserId,
        body: txRoomBody,
      },
    });
    await tx.conversation.update({
      where: { id: record.conversationId },
      data: { updatedAt: now },
    });
    if (record.proposal?.conversationId) {
      await tx.message.create({
        data: {
          conversationId: record.proposal.conversationId,
          senderId: midmanUserId,
          body: directChatBody,
        },
      });
      await tx.conversation.update({
        where: { id: record.proposal.conversationId },
        data: { updatedAt: now },
      });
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
      const reportReason = `[Deal ${transactionId.slice(0, 8)}: ${record.listing.title}] Marked as Scam.${reasonSuffix}`;
      await tx.report.create({
        data: {
          reporterId: midmanUserId,
          targetType: "USER",
          targetId: suspectedUserId,
          transactionId,
          reason: reportReason,
          status: "OPEN",
        },
      });
    }
  });

  return { ok: true, outcome };
}
