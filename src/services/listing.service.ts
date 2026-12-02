import "server-only";
import { prisma } from "@/lib/prisma";
import { GAME_VALUES, type GameValue } from "@/lib/constants/games";

export { createListing, updateListing, updateListingStatus } from "./listing-mutation.service";

export async function getListingCategories() {
  return prisma.listingCategory.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });
}

import type { ListingFilters } from "@/types/listing";
export type { ListingFilters };

export async function getActiveListings(filters: ListingFilters = {}) {
  const where: Record<string, unknown> = { status: "ACTIVE" };

  if (filters.query && filters.query.trim().length > 0) {
    const q = filters.query.trim();
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { collectorLevel: { contains: q, mode: "insensitive" } },
      { highestRank: { contains: q, mode: "insensitive" } },
    ];
  }

  if (filters.game && GAME_VALUES.includes(filters.game as GameValue)) {
    where.game = filters.game;
  }
  if (filters.categorySlug && filters.categorySlug !== "all") {
    where.category = { slug: filters.categorySlug };
  }
  if (filters.collectorLevel && filters.collectorLevel !== "all") {
    where.collectorLevel = filters.collectorLevel;
  }
  if (typeof filters.minSkins === "number" && filters.minSkins > 0) {
    where.skinsCount = { gte: filters.minSkins };
  }
  if (filters.highestRank && filters.highestRank !== "all") {
    where.highestRank = filters.highestRank;
  }
  const hasMin = typeof filters.minPriceCentavos === "number" && filters.minPriceCentavos > 0;
  const hasMax = typeof filters.maxPriceCentavos === "number" && filters.maxPriceCentavos > 0;
  if (hasMin || hasMax) {
    where.priceCentavos = {
      ...(hasMin ? { gte: filters.minPriceCentavos } : {}),
      ...(hasMax ? { lte: filters.maxPriceCentavos } : {}),
    };
  }

  const orderBy =
    filters.sort === "oldest"
      ? { createdAt: "asc" as const }
      : filters.sort === "price_asc"
        ? [{ priceCentavos: "asc" as const }, { createdAt: "desc" as const }]
        : filters.sort === "price_desc"
          ? [{ priceCentavos: "desc" as const }, { createdAt: "desc" as const }]
          : { createdAt: "desc" as const };

  return prisma.listing.findMany({
    where,
    include: {
      category: true,
      media: { orderBy: { sortOrder: "asc" } },
      seller: {
        select: {
          id: true,
          profile: { select: { username: true, displayName: true, avatarUrl: true } },
          midmanProfile: { select: { id: true, verificationStatus: true } },
          _count: { select: { sellerTransactions: { where: { status: "COMPLETED" } } } },
        },
      },
    },
    orderBy,
  });
}

export async function getListingById(id: string) {
  return prisma.listing.findUnique({
    where: { id },
    include: {
      category: true,
      media: { orderBy: { sortOrder: "asc" } },
      seller: {
        select: {
          id: true,
          profile: { select: { username: true, displayName: true, avatarUrl: true, bio: true } },
          midmanProfile: { select: { id: true, verificationStatus: true } },
          _count: { select: { sellerTransactions: { where: { status: "COMPLETED" } } } },
        },
      },
    },
  });
}

export async function getUserListings(sellerId: string) {
  return prisma.listing.findMany({
    where: { sellerId, status: { not: "REMOVED" } },
    include: {
      category: true,
      media: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getUserVerifiedSoldCount(userId: string) {
  return prisma.transaction.count({
    where: { sellerId: userId, status: "COMPLETED" },
  });
}

export async function getUserVerifiedBoughtCount(userId: string) {
  return prisma.transaction.count({
    where: { buyerId: userId, status: "COMPLETED" },
  });
}
