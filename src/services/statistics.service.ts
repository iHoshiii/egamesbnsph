import "server-only";
import { prisma } from "@/lib/prisma";
import { calculatePaymentBreakdown } from "@/lib/utils/midman-fee";
import type { StatsLedgerEntry, UserStatisticsData } from "@/types/statistics";

interface StatisticsOptions {
  midmanProfileId: string | null;
}

export async function getUserStatistics(
  userId: string,
  options: StatisticsOptions,
): Promise<UserStatisticsData> {
  const showMidmanRevenue = Boolean(options.midmanProfileId);

  const orFilters: Record<string, unknown>[] = [
    { sellerId: userId },
    { buyerId: userId },
  ];
  if (options.midmanProfileId) {
    orFilters.push({ midmanProfileId: options.midmanProfileId });
  }

  const where = { status: "COMPLETED" as const, OR: orFilters };

  const rows = await prisma.transaction.findMany({
    where,
    include: {
      listing: { select: { title: true, game: true, priceCentavos: true } },
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
    },
    orderBy: [{ completedAt: "desc" }, { updatedAt: "desc" }],
  });

  const entries: StatsLedgerEntry[] = [];

  for (const r of rows) {
    const itemPrice = r.agreedAmountCentavos ?? r.listing.priceCentavos;
    const fee = r.midmanFeeCentavos ?? 0;
    const bd = calculatePaymentBreakdown({
      itemPriceCentavos: itemPrice,
      midmanFeeCentavos: fee,
      feePayer: r.feePayer,
      sellerFeeMode: r.sellerFeeMode,
    });
    const date = (r.completedAt ?? r.updatedAt).toISOString();
    const buyerName = r.buyer.profile?.displayName ?? r.buyer.profile?.username ?? "Buyer";
    const sellerName = r.seller.profile?.displayName ?? r.seller.profile?.username ?? "Seller";

    if (r.transactionType !== "ACCOUNT_SWAP" && r.sellerId === userId) {
      entries.push({
        id: `${r.id}-sale`,
        transactionId: r.id,
        type: "SALE",
        title: r.listing.title,
        game: r.listing.game,
        counterparty: buyerName,
        amountCentavos: bd.sellerPayoutCentavos,
        date,
      });
    }

    if (r.transactionType !== "ACCOUNT_SWAP" && r.buyerId === userId) {
      entries.push({
        id: `${r.id}-expense`,
        transactionId: r.id,
        type: "EXPENSE",
        title: r.listing.title,
        game: r.listing.game,
        counterparty: sellerName,
        amountCentavos: bd.buyerTotalCentavos,
        date,
      });
    }

    const countsAsMidman = Boolean(
      options.midmanProfileId && r.midmanProfileId === options.midmanProfileId,
    );

    if (showMidmanRevenue && countsAsMidman && fee > 0) {
      entries.push({
        id: `${r.id}-midman`,
        transactionId: r.id,
        type: "MIDMAN_FEE",
        transactionType: r.transactionType,
        title: r.listing.title,
        game: r.listing.game,
        counterparty: `${buyerName} & ${sellerName}`,
        amountCentavos: fee,
        date,
      });
    }
  }

  return { showMidmanRevenue, generatedAtMs: Date.now(), entries };
}
