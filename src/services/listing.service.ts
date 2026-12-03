import "server-only";
import { prisma } from "@/lib/prisma";
import { GAME_VALUES, type GameValue } from "@/lib/constants/games";
import { CACHE_KEYS, cachedJson, getMarketplaceCacheVersion } from "@/lib/redis";
import type { ListingFilters } from "@/types/listing";

export { createListing, updateListing, updateListingStatus } from "./listing-mutation.service";
export type { ListingFilters };

const DEFAULT_PAGE_SIZE = 24;
const MAX_PAGE_SIZE = 48;

const LISTING_CARD_INCLUDE = {
  category: true,
  media: { orderBy: { sortOrder: "asc" as const } },
  seller: {
    select: {
      id: true,
      profile: { select: { username: true, displayName: true, avatarUrl: true } },
      midmanProfile: { select: { id: true, verificationStatus: true } },
      _count: { select: { sellerTransactions: { where: { status: "COMPLETED" as const } } } },
    },
  },
};

function buildActiveListingQuery(filters: ListingFilters) {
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
  if (filters.game && GAME_VALUES.includes(filters.game as GameValue)) where.game = filters.game;
  if (filters.categorySlug && filters.categorySlug !== "all") where.category = { slug: filters.categorySlug };
  if (filters.collectorLevel && filters.collectorLevel !== "all") where.collectorLevel = filters.collectorLevel;
  if (typeof filters.minSkins === "number" && filters.minSkins > 0) where.skinsCount = { gte: filters.minSkins };
  if (filters.highestRank && filters.highestRank !== "all") where.highestRank = filters.highestRank;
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
  return { where, orderBy };
}

export async function getListingCategories() {
  return cachedJson(CACHE_KEYS.CATEGORIES, 300, () =>
    prisma.listingCategory.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  );
}

export async function getActiveListings(filters: ListingFilters = {}) {
  const take = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(filters.limit ?? DEFAULT_PAGE_SIZE)));
  const isHomePreview = take === 3 && Object.keys(filters).every((k) => k === "limit");
  const load = () => {
    const { where, orderBy } = buildActiveListingQuery(filters);
    return prisma.listing.findMany({ where, include: LISTING_CARD_INCLUDE, orderBy, take });
  };
  return isHomePreview ? cachedJson(CACHE_KEYS.HOME_LISTINGS, 45, load) : load();
}

export async function getActiveListingsPage(filters: ListingFilters = {}) {
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(filters.limit ?? DEFAULT_PAGE_SIZE)));
  const ver = await getMarketplaceCacheVersion();
  const cacheKey = `eg:mkt:v${ver}:${JSON.stringify({ ...filters, page, limit: pageSize })}`;

  return cachedJson(cacheKey, 45, async () => {
    const { where, orderBy } = buildActiveListingQuery(filters);
    const [items, totalCount] = await Promise.all([
      prisma.listing.findMany({
        where,
        include: LISTING_CARD_INCLUDE,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.listing.count({ where }),
    ]);
    return { items, totalCount, page, pageSize, totalPages: Math.max(1, Math.ceil(totalCount / pageSize)) };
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
    include: { category: true, media: { orderBy: { sortOrder: "asc" } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getUserVerifiedSoldCount(userId: string) {
  return prisma.transaction.count({ where: { sellerId: userId, status: "COMPLETED" } });
}

export async function getUserVerifiedBoughtCount(userId: string) {
  return prisma.transaction.count({ where: { buyerId: userId, status: "COMPLETED" } });
}
