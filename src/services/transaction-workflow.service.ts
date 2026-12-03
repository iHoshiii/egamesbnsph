import "server-only";
import { prisma } from "@/lib/prisma";
import {
  buildMidmanAcceptedMessage,
  SYSTEM_MESSAGE_PREFIX,
} from "@/lib/utils/transaction-messages";

export async function midmanRespondAssignment(
  transactionId: string,
  midmanUserId: string,
  accept: boolean,
  reason?: string,
) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      midmanProfile: { select: { id: true, userId: true, displayName: true } },
      proposal: { select: { id: true, conversationId: true } },
    },
  });

  if (!record || record.midmanProfile.userId !== midmanUserId) {
    throw new Error("Unauthorized midman action.");
  }
  if (record.status !== "MIDMAN_ASSIGNED") {
    throw new Error("Assignment can no longer be changed.");
  }

  if (!accept) {
    const now = new Date();
    const mmName = record.midmanProfile.displayName;
    const cleanReason = reason?.trim().slice(0, 300) ?? "";
    const reasonText = cleanReason ? ` Reason: ${cleanReason}` : "";
    return prisma.$transaction(async (tx) => {
      await tx.transaction.update({
        where: { id: transactionId },
        data: { status: "CANCELLED" },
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
          body: `${SYSTEM_MESSAGE_PREFIX}${mmName} declined this transaction assignment.${reasonText} Click Go Back to Chat below to return to your conversation and choose another midman.`,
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
            body: `${SYSTEM_MESSAGE_PREFIX}${mmName} declined the midman request.${reasonText} Your chat is unlocked so you can choose another midman.`,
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
          eventType: "MIDMAN_DECLINED",
          summary: `${mmName} declined the assignment.${reasonText}`,
        },
      });
    });
  }

  return prisma.$transaction(async (tx) => {
    const agg = await tx.transactionQueue.aggregate({
      where: {
        midmanProfileId: record.midmanProfileId,
        status: { in: ["WAITING", "IN_PROGRESS"] },
      },
      _max: { position: true },
    });
    const nextPos = (agg._max.position ?? 0) + 1;

    await tx.transactionQueue.create({
      data: {
        transactionId,
        midmanProfileId: record.midmanProfileId,
        position: nextPos,
        status: "WAITING",
      },
    });
    await tx.transactionAgreement.deleteMany({ where: { transactionId } });
    await tx.transaction.update({
      where: { id: transactionId },
      data: { status: "QUEUED", setupStage: "ACKNOWLEDGE_FLOW", roleVotes: {}, feeVotes: {} },
    });
    await tx.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: midmanUserId,
        body: buildMidmanAcceptedMessage(record.midmanProfile.displayName, record.transactionType),
      },
    });
    await tx.conversation.update({
      where: { id: record.conversationId },
      data: { updatedAt: new Date() },
    });
    await tx.transactionEvent.create({
      data: {
        transactionId,
        actorId: midmanUserId,
        eventType: "MIDMAN_ACCEPTED",
        summary: `${record.midmanProfile.displayName} accepted this transaction.`,
      },
    });
  });
}

export { confirmSellerPayoutReceived, markTransactionDone } from "./transaction-complete.service";
export { sendMidmanPayoutReceipt, submitSellerPayoutDetails } from "./transaction-payout.service";
