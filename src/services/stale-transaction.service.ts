import "server-only";
import { prisma } from "@/lib/prisma";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";

export async function expireStaleTransactions(hoursIdle = 24) {
  const cutoff = new Date(Date.now() - hoursIdle * 60 * 60 * 1000);
  const stale = await prisma.transaction.findMany({
    where: {
      status: { in: ["MIDMAN_ASSIGNED", "PAYMENT_PENDING"] },
      updatedAt: { lt: cutoff },
    },
    include: {
      midmanProfile: { select: { userId: true } },
      proposal: { select: { id: true, conversationId: true } },
    },
    take: 50,
  });

  if (stale.length === 0) return { expiredCount: 0 };

  const now = new Date();
  for (const tx of stale) {
    await prisma.$transaction(async (db) => {
      await db.transaction.update({ where: { id: tx.id }, data: { status: "CANCELLED" } });
      await db.transactionQueue.updateMany({ where: { transactionId: tx.id }, data: { status: "REMOVED" } });
      await db.listing.updateMany({ where: { id: tx.listingId, status: "RESERVED" }, data: { status: "ACTIVE" } });
      await db.transactionProposal.updateMany({ where: { id: tx.proposalId, status: "ACCEPTED" }, data: { status: "EXPIRED" } });
      await db.message.create({
        data: {
          conversationId: tx.conversationId,
          senderId: tx.midmanProfile.userId,
          body: `${SYSTEM_MESSAGE_PREFIX}This transaction expired after ${hoursIdle} hours of inactivity. The listing has been released and direct chat is unlocked.`,
          createdAt: now,
        },
      });
      await db.transactionEvent.create({
        data: {
          transactionId: tx.id,
          actorId: tx.midmanProfile.userId,
          eventType: "TRANSACTION_EXPIRED",
          summary: `Auto-expired after ${hoursIdle}h of inactivity.`,
        },
      });
    });
  }

  return { expiredCount: stale.length };
}
