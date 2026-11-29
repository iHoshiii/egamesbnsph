import "server-only";
import { prisma } from "@/lib/prisma";

export async function markFulfillmentSubmitted(
  transactionId: string,
  sellerId: string,
  fulfillmentNotes: string,
) {
  const record = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!record || record.sellerId !== sellerId || record.status !== "PAYMENT_VERIFIED") {
    throw new Error("Fulfillment can only be submitted after payment verification.");
  }

  return prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data: { fulfillmentNotes, status: "FULFILLMENT_PENDING" },
    }),
    prisma.transactionEvent.create({
      data: {
        transactionId,
        actorId: sellerId,
        eventType: "FULFILLMENT_SUBMITTED",
        summary: "Seller marked fulfillment as completed.",
      },
    }),
  ]);
}

export async function confirmReceiptAndComplete(transactionId: string, buyerId: string) {
  const record = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!record || record.buyerId !== buyerId || record.status !== "FULFILLMENT_PENDING") {
    throw new Error("Confirmation is only available after seller fulfillment.");
  }

  const now = new Date();
  return prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data: { status: "COMPLETED", buyerConfirmedAt: now, completedAt: now },
    }),
    prisma.listing.update({ where: { id: record.listingId }, data: { status: "SOLD" } }),
    prisma.transactionQueue.updateMany({ where: { transactionId }, data: { status: "COMPLETED" } }),
    prisma.midmanProfile.update({
      where: { id: record.midmanProfileId },
      data: { completedCount: { increment: 1 } },
    }),
    prisma.transactionEvent.create({
      data: {
        transactionId,
        actorId: buyerId,
        eventType: "COMPLETED",
        summary: "Buyer confirmed receipt. Transaction completed.",
      },
    }),
  ]);
}
