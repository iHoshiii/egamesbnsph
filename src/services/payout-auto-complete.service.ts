import "server-only";
import { prisma } from "@/lib/prisma";
import { invalidateListingsCache } from "@/lib/redis";
import {
  extractPayoutMeta,
  HOUR_MS,
  PAYOUT_AUTO_COMPLETE_HOURS,
} from "@/lib/utils/transaction-timers";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";
import { purgeListingMedia } from "./listing-media-cleanup.service";

const PAYOUT_REMINDERS = [
  { eventType: "PAYOUT_WARN_1H", remainingHours: 1, label: "1 hour" },
  { eventType: "PAYOUT_WARN_3H", remainingHours: 3, label: "3 hours" },
  { eventType: "PAYOUT_WARN_12H", remainingHours: 12, label: "12 hours" },
] as const;

// Auto-completes payouts 24h after receipt upload and sends 12h/3h/1h system reminders
export async function processPayoutAutoComplete() {
  const now = new Date();
  const nowMs = now.getTime();
  const rows = await prisma.transaction.findMany({
    where: {
      status: "FULFILLMENT_PENDING",
      fulfillmentNotes: { contains: "payoutReceiptUrl" },
    },
    include: {
      midmanProfile: { select: { id: true, userId: true, displayName: true } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
      events: {
        where: { eventType: { in: ["PAYOUT_WARN_12H", "PAYOUT_WARN_3H", "PAYOUT_WARN_1H"] } },
        select: { eventType: true },
      },
    },
    take: 50,
  });

  let completedCount = 0;
  let remindedCount = 0;

  for (const tx of rows) {
    const meta = extractPayoutMeta(tx.fulfillmentNotes);
    if (!meta.hasReceipt) continue;
    const sentMs = meta.payoutSentAtMs ?? tx.updatedAt.getTime();
    const deadlineMs = sentMs + PAYOUT_AUTO_COMPLETE_HOURS * HOUR_MS;
    const remainingMs = deadlineMs - nowMs;

    if (remainingMs <= 0) {
      const vouchLink = `/midmen/${tx.midmanProfileId}#vouches`;
      await prisma.$transaction([
        prisma.transaction.update({ where: { id: tx.id }, data: { status: "COMPLETED", completedAt: now } }),
        prisma.listing.update({ where: { id: tx.listingId }, data: { status: "SOLD" } }),
        prisma.transactionQueue.updateMany({ where: { transactionId: tx.id }, data: { status: "COMPLETED" } }),
        prisma.midmanProfile.update({ where: { id: tx.midmanProfileId }, data: { completedCount: { increment: 1 } } }),
        prisma.transactionEvent.create({
          data: {
            transactionId: tx.id,
            actorId: tx.midmanProfile.userId,
            eventType: "COMPLETED_AUTO_24H",
            summary: "Auto-completed 24h after midman payout receipt with no dispute.",
          },
        }),
        prisma.message.create({
          data: {
            conversationId: tx.conversationId,
            senderId: tx.midmanProfile.userId,
            body: `${SYSTEM_MESSAGE_PREFIX}24 hours have passed since the payout receipt was sent with no dispute. This transaction is now automatically completed!`,
            createdAt: now,
          },
        }),
        prisma.message.create({
          data: {
            conversationId: tx.conversationId,
            senderId: tx.midmanProfile.userId,
            body: `Thank you for trusting ${tx.midmanProfile.displayName} and egamesbnsph! Consider rating and leaving a comment here: ${vouchLink}`,
            createdAt: new Date(nowMs + 10),
          },
        }),
        prisma.conversation.update({ where: { id: tx.conversationId }, data: { updatedAt: new Date(nowMs + 10) } }),
      ]);
      void purgeListingMedia(tx.listingId);
      completedCount += 1;
      continue;
    }

    const sentTypes = new Set(tx.events.map((e) => e.eventType));
    const sellerName = tx.seller.profile?.displayName ?? tx.seller.profile?.username ?? "Seller";
    const due = PAYOUT_REMINDERS.find(
      (r) => remainingMs <= r.remainingHours * HOUR_MS && !sentTypes.has(r.eventType),
    );
    if (due) {
      await prisma.$transaction([
        prisma.message.create({
          data: {
            conversationId: tx.conversationId,
            senderId: tx.midmanProfile.userId,
            body: `${SYSTEM_MESSAGE_PREFIX}Reminder for @${sellerName}: This transaction will automatically complete in ${due.label} unless you confirm payout received or open a dispute.`,
            createdAt: now,
          },
        }),
        prisma.conversation.update({ where: { id: tx.conversationId }, data: { updatedAt: now } }),
        prisma.transactionEvent.create({
          data: {
            transactionId: tx.id,
            actorId: tx.midmanProfile.userId,
            eventType: due.eventType,
            summary: `Sent ${due.label} payout auto-complete reminder.`,
          },
        }),
      ]);
      remindedCount += 1;
    }
  }

  if (completedCount > 0) await invalidateListingsCache();
  return { completedCount, remindedCount };
}
