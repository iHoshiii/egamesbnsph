import "server-only";
import { prisma } from "@/lib/prisma";
import { buildPostSurrenderMessages } from "@/lib/utils/surrender-messages";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";

export async function reviewSurrenderInfo(
  surrenderId: string,
  midmanUserId: string,
  decision: "APPROVED" | "REJECTED",
  notes = "",
) {
  const row = await prisma.transactionSurrender.findUnique({
    where: { id: surrenderId },
    include: {
      user: { select: { profile: { select: { displayName: true, username: true } } } },
      transaction: {
        include: {
          buyer: { select: { profile: { select: { displayName: true, username: true } } } },
          seller: { select: { profile: { select: { displayName: true, username: true } } } },
          midmanProfile: { select: { userId: true, displayName: true } },
          surrenders: { select: { id: true, userId: true, status: true } },
        },
      },
    },
  });

  if (!row || row.transaction.midmanProfile.userId !== midmanUserId) {
    throw new Error("Only the assigned midman can review surrendered info.");
  }
  if (row.transaction.status !== "PAYMENT_VERIFIED") {
    throw new Error("Surrender review is only available while payment is verified.");
  }

  const tx = row.transaction;
  const submitterName = row.user.profile?.displayName ?? row.user.profile?.username ?? "User";
  const buyerName = tx.buyer.profile?.displayName ?? tx.buyer.profile?.username ?? "Buyer";
  const sellerName = tx.seller.profile?.displayName ?? tx.seller.profile?.username ?? "Seller";
  const midmanName = tx.midmanProfile.displayName;
  const now = new Date();

  if (decision === "REJECTED") {
    const noteText = notes ? ` Reason: ${notes}` : "";
    await prisma.$transaction([
      prisma.transactionSurrender.update({
        where: { id: surrenderId },
        data: { status: "REJECTED", reviewNotes: notes || null, reviewedById: midmanUserId, reviewedAt: now },
      }),
      prisma.transaction.update({
        where: { id: tx.id },
        data: { surrenderStage: "AWAITING_SUBMISSION" },
      }),
      prisma.message.create({
        data: {
          conversationId: tx.conversationId,
          senderId: midmanUserId,
          body: `${SYSTEM_MESSAGE_PREFIX}@${midmanName} requested @${submitterName} to resubmit verification info.${noteText}`,
          createdAt: now,
        },
      }),
      prisma.conversation.update({ where: { id: tx.conversationId }, data: { updatedAt: now } }),
      prisma.transactionEvent.create({
        data: { transactionId: tx.id, actorId: midmanUserId, eventType: "SURRENDER_REJECTED", summary: `@${midmanName} rejected verification info from @${submitterName}.` },
      }),
    ]);
    return { ok: true, completedAll: false };
  }

  const approvedUserIds = new Set(
    tx.surrenders.filter((s) => s.id === surrenderId || s.status === "APPROVED").map((s) => s.userId),
  );
  const allApproved = tx.surrenderRequiredUserIds.every((uid) => approvedUserIds.has(uid));
  const nextBodies = allApproved
    ? buildPostSurrenderMessages({
        transactionType: tx.transactionType,
        buyerName,
        sellerName,
        midmanName,
        infoSurrendered: true,
      })
    : [];

  await prisma.$transaction([
    prisma.transactionSurrender.update({
      where: { id: surrenderId },
      data: { status: "APPROVED", reviewNotes: notes || null, reviewedById: midmanUserId, reviewedAt: now },
    }),
    prisma.transaction.update({
      where: { id: tx.id },
      data: { surrenderStage: allApproved ? "APPROVED" : tx.surrenderStage },
    }),
    prisma.message.create({
      data: {
        conversationId: tx.conversationId,
        senderId: midmanUserId,
        body: `${SYSTEM_MESSAGE_PREFIX}@${midmanName} verified and approved @${submitterName}'s submitted info.`,
        createdAt: now,
      },
    }),
    ...nextBodies.map((body, idx) =>
      prisma.message.create({
        data: { conversationId: tx.conversationId, senderId: midmanUserId, body, createdAt: new Date(now.getTime() + (idx + 1) * 10) },
      }),
    ),
    prisma.conversation.update({ where: { id: tx.conversationId }, data: { updatedAt: new Date(now.getTime() + 30) } }),
    prisma.transactionEvent.create({
      data: { transactionId: tx.id, actorId: midmanUserId, eventType: "SURRENDER_APPROVED", summary: `@${midmanName} approved verification info from @${submitterName}.` },
    }),
  ]);
  return { ok: true, completedAll: allApproved };
}
