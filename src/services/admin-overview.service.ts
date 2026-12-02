import "server-only";
import { prisma } from "@/lib/prisma";

export interface AdminCompletedFeeItem {
  midmanProfileId: string;
  transactionType: string;
  feeCentavos: number;
  date: string;
}

export async function getAdminOverviewData() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    newUsers7d,
    suspendedOrBannedUsers,
    verifiedMidmen,
    totalMidmen,
    activeListings,
    totalListings,
    activeTransactions,
    completedTxAgg,
    completedMidmanFeeRows,
    users,
    midmen,
    listings,
    transactions,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.userProfile.count({ where: { status: { in: ["SUSPENDED", "BANNED"] } } }),
    prisma.midmanProfile.count({ where: { verificationStatus: "VERIFIED" } }),
    prisma.midmanProfile.count(),
    prisma.listing.count({ where: { status: "ACTIVE" } }),
    prisma.listing.count({ where: { status: { not: "REMOVED" } } }),
    prisma.transaction.count({ where: { status: { notIn: ["COMPLETED", "CANCELLED"] } } }),
    prisma.transaction.aggregate({
      where: { status: "COMPLETED" },
      _count: { id: true },
      _sum: { agreedAmountCentavos: true, midmanFeeCentavos: true },
    }),
    prisma.transaction.findMany({
      where: { status: "COMPLETED" },
      select: { midmanProfileId: true, transactionType: true, midmanFeeCentavos: true, completedAt: true, updatedAt: true },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        profile: { select: { username: true, displayName: true, status: true } },
        roles: { select: { role: true } },
        midmanProfile: { select: { id: true, displayName: true, verificationStatus: true } },
        _count: { select: { listings: true, buyerTransactions: true, sellerTransactions: true } },
      },
    }),
    prisma.midmanProfile.findMany({
      orderBy: [{ verificationStatus: "asc" }, { completedCount: "desc" }],
      include: {
        user: { select: { id: true, email: true, profile: { select: { username: true, status: true } } } },
      },
    }),
    prisma.listing.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        seller: { select: { profile: { select: { displayName: true, username: true } } } },
        category: { select: { name: true } },
      },
    }),
    prisma.transaction.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        listing: { select: { title: true, priceCentavos: true } },
        buyer: { select: { profile: { select: { displayName: true } } } },
        seller: { select: { profile: { select: { displayName: true } } } },
        midmanProfile: { select: { displayName: true } },
      },
    }),
  ]);

  const midmanEarningsById = new Map<string, number>();
  const completedMidmanFees: AdminCompletedFeeItem[] = completedMidmanFeeRows.map((row) => {
    const fee = row.midmanFeeCentavos ?? 0;
    midmanEarningsById.set(row.midmanProfileId, (midmanEarningsById.get(row.midmanProfileId) ?? 0) + fee);
    return {
      midmanProfileId: row.midmanProfileId,
      transactionType: row.transactionType,
      feeCentavos: fee,
      date: (row.completedAt ?? row.updatedAt).toISOString(),
    };
  });

  return {
    completedMidmanFees,
    metrics: {
      totalUsers,
      newUsers7d,
      suspendedOrBannedUsers,
      verifiedMidmen,
      totalMidmen,
      activeListings,
      totalListings,
      activeTransactions,
      completedTransactions: completedTxAgg._count.id,
      completedVolumeCentavos: completedTxAgg._sum.agreedAmountCentavos ?? 0,
      totalMidmanEarningsCentavos: completedTxAgg._sum.midmanFeeCentavos ?? 0,
    },
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      username: u.profile?.username ?? "user",
      displayName: u.profile?.displayName ?? u.email,
      status: u.profile?.status ?? "ACTIVE",
      roles: u.roles.map((r) => r.role),
      midmanProfileId: u.midmanProfile?.id ?? null,
      midmanStatus: u.midmanProfile?.verificationStatus ?? null,
      listingsCount: u._count.listings,
      dealsCount: u._count.buyerTransactions + u._count.sellerTransactions,
      createdAt: u.createdAt.toISOString(),
    })),
    midmen: midmen.map((m) => ({
      id: m.id,
      userId: m.userId,
      displayName: m.displayName,
      username: m.user.profile?.username ?? "midman",
      email: m.user.email,
      verificationStatus: m.verificationStatus,
      availabilityStatus: m.availabilityStatus,
      ratingAverage: Number(m.ratingAverage),
      completedCount: m.completedCount,
      earningsCentavos: midmanEarningsById.get(m.id) ?? 0,
    })),
    listings: listings.map((l) => ({
      id: l.id,
      title: l.title,
      game: l.game,
      categoryName: l.category.name,
      priceCentavos: l.priceCentavos,
      status: l.status,
      sellerName: l.seller.profile?.displayName ?? l.seller.profile?.username ?? "Seller",
      createdAt: l.createdAt.toISOString(),
    })),
    transactions: transactions.map((t) => ({
      id: t.id,
      listingTitle: t.listing.title,
      transactionType: t.transactionType,
      status: t.status,
      amountCentavos: t.agreedAmountCentavos ?? t.listing.priceCentavos,
      buyerName: t.buyer.profile?.displayName ?? "Buyer",
      sellerName: t.seller.profile?.displayName ?? "Seller",
      midmanName: t.midmanProfile.displayName,
      updatedAt: t.updatedAt.toISOString(),
    })),
  };
}
