import "server-only";
import { prisma } from "@/lib/prisma";
import { evaluateSurrenderVotes, parseSurrenderVotes } from "@/lib/utils/surrender-flow";
import { buildPostSurrenderMessages } from "@/lib/utils/surrender-messages";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";
import type { SurrenderVoteChoice } from "@/types/surrender";

export async function voteSurrenderRequirement(
  transactionId: string,
  userId: string,
  choice: SurrenderVoteChoice,
) {
  const tx = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
      midmanProfile: { select: { userId: true, displayName: true } },
    },
  });

  if (!tx || (tx.buyerId !== userId && tx.sellerId !== userId)) {
    throw new Error("Only the buyer or seller can vote on info surrender.");
  }
  if (tx.status !== "PAYMENT_VERIFIED" || tx.surrenderStage !== "PENDING_VOTE") {
    throw new Error("Surrender voting is not active right now.");
  }
  if (tx.transactionType === "DIRECT_BUY" && choice !== "SELLER" && choice !== "NONE") {
    throw new Error("For direct buy, only Seller surrender or Skip is allowed.");
  }

  const votes = { ...parseSurrenderVotes(tx.surrenderVotes), [userId]: choice };
  const result = evaluateSurrenderVotes(votes, tx.buyerId, tx.sellerId, tx.transactionType);
  if (!result.agreed) {
    await prisma.transaction.update({ where: { id: transactionId }, data: { surrenderVotes: votes } });
    return { agreed: false, conflict: result.conflict };
  }

  const buyerName = tx.buyer.profile?.displayName ?? tx.buyer.profile?.username ?? "Buyer";
  const sellerName = tx.seller.profile?.displayName ?? tx.seller.profile?.username ?? "Seller";
  const midmanName = tx.midmanProfile.displayName;
  const now = new Date();

  if (result.requiredUserIds.length === 0) {
    const nextBodies = buildPostSurrenderMessages({
      transactionType: tx.transactionType,
      buyerName,
      sellerName,
      midmanName,
      infoSurrendered: false,
    });
    await prisma.$transaction([
      prisma.transaction.update({
        where: { id: transactionId },
        data: { surrenderVotes: votes, surrenderStage: "SKIPPED", surrenderRequiredUserIds: [] },
      }),
      prisma.message.create({
        data: {
          conversationId: tx.conversationId,
          senderId: tx.midmanProfile.userId,
          body: `${SYSTEM_MESSAGE_PREFIX}Both parties agreed to skip info surrender.`,
          createdAt: now,
        },
      }),
      ...nextBodies.map((body, idx) =>
        prisma.message.create({
          data: { conversationId: tx.conversationId, senderId: tx.midmanProfile.userId, body, createdAt: new Date(now.getTime() + (idx + 1) * 10) },
        }),
      ),
      prisma.conversation.update({ where: { id: tx.conversationId }, data: { updatedAt: new Date(now.getTime() + 30) } }),
      prisma.transactionEvent.create({
        data: { transactionId, actorId: userId, eventType: "SURRENDER_SKIPPED", summary: "Both parties agreed to skip info surrender." },
      }),
    ]);
    return { agreed: true, skipped: true };
  }

  const whoNames = result.requiredUserIds.map((uid) => (uid === tx.buyerId ? `@${buyerName}` : `@${sellerName}`)).join(" and ");
  const waitingLine =
    result.requiredUserIds.length === 1
      ? ` @${result.requiredUserIds[0] === tx.buyerId ? sellerName : buyerName}, kindly wait until @${midmanName} confirms the submitted verification info.`
      : ` Please submit your verification info below and wait until @${midmanName} confirms.`;
  await prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data: { surrenderVotes: votes, surrenderStage: "AWAITING_SUBMISSION", surrenderRequiredUserIds: result.requiredUserIds },
    }),
    prisma.message.create({
      data: {
        conversationId: tx.conversationId,
        senderId: tx.midmanProfile.userId,
        body: `${SYSTEM_MESSAGE_PREFIX}Both parties agreed that ${whoNames} will surrender verification info privately to @${midmanName}. Only @${midmanName} can view submitted files.${waitingLine}`,
        createdAt: now,
      },
    }),
    prisma.conversation.update({ where: { id: tx.conversationId }, data: { updatedAt: now } }),
    prisma.transactionEvent.create({
      data: { transactionId, actorId: userId, eventType: "SURRENDER_AGREED", summary: `Parties agreed that ${whoNames} will surrender info.` },
    }),
  ]);
  return { agreed: true, skipped: false };
}
