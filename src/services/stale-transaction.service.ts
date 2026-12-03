import "server-only";
import { prisma } from "@/lib/prisma";
import { invalidateListingsCache } from "@/lib/redis";
import { HOUR_MS, PREPAY_EXPIRE_HOURS } from "@/lib/utils/transaction-timers";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";

export async function expireStaleTransactions(hoursIdle = PREPAY_EXPIRE_HOURS) {
  const now = new Date();
  const nowMs = now.getTime();
  const warnCutoff = new Date(nowMs - Math.max(1, hoursIdle - 1) * HOUR_MS);
  const expireCutoffMs = nowMs - hoursIdle * HOUR_MS;

  const candidates = await prisma.transaction.findMany({
    where: {
      status: { in: ["MIDMAN_ASSIGNED", "QUEUED", "PAYMENT_PENDING"] },
      updatedAt: { lt: warnCutoff },
    },
    include: {
      midmanProfile: { select: { userId: true } },
      proposal: { select: { id: true, conversationId: true } },
      events: { where: { eventType: "PREPAY_WARN_1H" }, select: { id: true }, take: 1 },
    },
    take: 50,
  });

  let expiredCount = 0;
  let warnedCount = 0;

  for (const tx of candidates) {
    if (tx.updatedAt.getTime() <= expireCutoffMs) {
      await prisma.$transaction(async (db) => {
        await db.transaction.update({ where: { id: tx.id }, data: { status: "CANCELLED" } });
        await db.transactionQueue.updateMany({ where: { transactionId: tx.id }, data: { status: "REMOVED" } });
        await db.listing.updateMany({ where: { id: tx.listingId, status: "RESERVED" }, data: { status: "ACTIVE" } });
        await db.transactionProposal.updateMany({ where: { id: tx.proposalId, status: "ACCEPTED" }, data: { status: "EXPIRED" } });
        await db.message.create({
          data: {
            conversationId: tx.conversationId,
            senderId: tx.midmanProfile.userId,
            body: `${SYSTEM_MESSAGE_PREFIX}This transaction auto-cancelled after ${hoursIdle} hours of inactivity before payment. The listing is active again and direct chat is unlocked.`,
            createdAt: now,
          },
        });
        await db.conversation.update({ where: { id: tx.conversationId }, data: { updatedAt: now } });
        if (tx.proposal?.conversationId) {
          await db.message.create({
            data: {
              conversationId: tx.proposal.conversationId,
              senderId: tx.midmanProfile.userId,
              body: `${SYSTEM_MESSAGE_PREFIX}Your midman request auto-cancelled after ${hoursIdle} hours of inactivity. You can propose a midman again anytime.`,
              createdAt: now,
            },
          });
          await db.conversation.update({ where: { id: tx.proposal.conversationId }, data: { updatedAt: now } });
        }
        await db.transactionEvent.create({
          data: {
            transactionId: tx.id,
            actorId: tx.midmanProfile.userId,
            eventType: "TRANSACTION_EXPIRED",
            summary: `Auto-cancelled after ${hoursIdle}h of pre-payment inactivity.`,
          },
        });
      });
      expiredCount += 1;
    } else if (tx.events.length === 0) {
      await prisma.$transaction([
        prisma.message.create({
          data: {
            conversationId: tx.conversationId,
            senderId: tx.midmanProfile.userId,
            body: `${SYSTEM_MESSAGE_PREFIX}Reminder: This transaction will automatically cancel in 1 hour if there is no activity.`,
            createdAt: now,
          },
        }),
        prisma.conversation.update({ where: { id: tx.conversationId }, data: { updatedAt: now } }),
        prisma.transactionEvent.create({
          data: {
            transactionId: tx.id,
            actorId: tx.midmanProfile.userId,
            eventType: "PREPAY_WARN_1H",
            summary: "Sent 1-hour pre-payment expiry reminder.",
          },
        }),
      ]);
      warnedCount += 1;
    }
  }

  if (expiredCount > 0) await invalidateListingsCache();
  return { expiredCount, warnedCount };
}
