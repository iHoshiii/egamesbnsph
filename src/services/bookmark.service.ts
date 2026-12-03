import "server-only";
import { prisma } from "@/lib/prisma";

export async function isListingBookmarked(userId: string, listingId: string): Promise<boolean> {
  const found = await prisma.listingBookmark.findUnique({
    where: { userId_listingId: { userId, listingId } },
    select: { id: true },
  });
  return Boolean(found);
}

export async function toggleListingBookmark(
  userId: string,
  listingId: string,
): Promise<{ bookmarked: boolean }> {
  const existing = await prisma.listingBookmark.findUnique({
    where: { userId_listingId: { userId, listingId } },
    select: { id: true },
  });
  if (existing) {
    await prisma.listingBookmark.delete({ where: { id: existing.id } });
    return { bookmarked: false };
  }

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, status: true, sellerId: true },
  });
  if (!listing || listing.status === "REMOVED") {
    throw new Error("Listing not found.");
  }
  if (listing.sellerId === userId) {
    throw new Error("You cannot bookmark your own listing.");
  }

  await prisma.listingBookmark.create({ data: { userId, listingId } });
  return { bookmarked: true };
}

export async function getUserBookmarkedListings(userId: string) {
  const rows = await prisma.listingBookmark.findMany({
    where: { userId, listing: { status: { not: "REMOVED" } } },
    orderBy: { createdAt: "desc" },
    include: {
      listing: {
        include: {
          category: { select: { name: true } },
          media: { orderBy: { sortOrder: "asc" } },
          seller: {
            select: {
              profile: { select: { displayName: true, username: true } },
              midmanProfile: { select: { verificationStatus: true } },
              _count: { select: { sellerTransactions: { where: { status: "COMPLETED" } } } },
            },
          },
        },
      },
    },
  });

  return rows.map((r) => ({
    id: r.listing.id,
    game: r.listing.game,
    title: r.listing.title,
    status: r.listing.status,
    priceCentavos: r.listing.priceCentavos,
    skinsCount: r.listing.skinsCount,
    collectorLevel: r.listing.collectorLevel,
    highestRank: r.listing.highestRank,
    midmanPreference: r.listing.midmanPreference,
    categoryName: r.listing.category.name,
    sellerName: r.listing.seller.profile?.displayName ?? r.listing.seller.profile?.username ?? "Seller",
    sellerIsMidman: r.listing.seller.midmanProfile?.verificationStatus === "VERIFIED",
    sellerSoldCount: r.listing.seller._count.sellerTransactions,
    createdAt: r.listing.createdAt.toISOString(),
    media: r.listing.media.map((m) => ({
      id: m.id,
      mediaType: m.mediaType,
      publicUrl: m.publicUrl,
    })),
  }));
}
