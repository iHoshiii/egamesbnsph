import "server-only";
import { prisma } from "@/lib/prisma";

export async function createReview(
  transactionId: string,
  reviewerId: string,
  rating: number,
  comment: string,
) {
  const tx = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { reviews: { select: { reviewerId: true } } },
  });

  if (!tx || (tx.buyerId !== reviewerId && tx.sellerId !== reviewerId)) {
    throw new Error("Only the buyer or seller can review this transaction.");
  }
  if (tx.status !== "COMPLETED") {
    throw new Error("Reviews are only allowed for completed transactions.");
  }
  if (tx.reviews.some((r) => r.reviewerId === reviewerId)) {
    throw new Error("You have already submitted a review for this transaction.");
  }

  const vouchSlug = `vouch-${transactionId.slice(0, 8)}-${crypto.randomUUID().slice(0, 6)}`;

  return prisma.$transaction(async (db) => {
    const review = await db.review.create({
      data: {
        transactionId,
        reviewerId,
        midmanProfileId: tx.midmanProfileId,
        rating,
        comment,
        vouchSlug,
      },
    });

    const stats = await db.review.aggregate({
      where: { midmanProfileId: tx.midmanProfileId },
      _avg: { rating: true },
    });

    await db.midmanProfile.update({
      where: { id: tx.midmanProfileId },
      data: { ratingAverage: stats._avg.rating ?? rating },
    });

    return review;
  });
}

export async function getEligibleTransactionsForMidmanVouch(
  midmanProfileId: string,
  userId: string,
) {
  const rows = await prisma.transaction.findMany({
    where: {
      midmanProfileId,
      status: "COMPLETED",
      OR: [{ buyerId: userId }, { sellerId: userId }],
      reviews: { none: { reviewerId: userId } },
    },
    orderBy: { completedAt: "desc" },
    select: {
      id: true,
      completedAt: true,
      listing: { select: { title: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    listingTitle: r.listing.title,
    completedAt: r.completedAt?.toISOString() ?? null,
  }));
}

export async function getReviewByVouchSlug(vouchSlug: string) {
  return prisma.review.findUnique({
    where: { vouchSlug },
    include: {
      reviewer: {
        select: { profile: { select: { displayName: true, username: true } } },
      },
      midmanProfile: { select: { id: true, displayName: true } },
      transaction: {
        select: {
          id: true,
          transactionType: true,
          buyerId: true,
          sellerId: true,
          fulfillmentNotes: true,
          agreedAmountCentavos: true,
          completedAt: true,
          listing: { select: { title: true } },
        },
      },
    },
  });
}
