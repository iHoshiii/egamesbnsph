import "server-only";
import { prisma } from "@/lib/prisma";

import type { MidmanCompletedTxItem } from "@/types/profile";
export type { MidmanCompletedTxItem };

export async function getMidmanCompletedTransactions(
  midmanProfileId: string,
): Promise<MidmanCompletedTxItem[]> {
  const rows = await prisma.transaction.findMany({
    where: { midmanProfileId, status: "COMPLETED" },
    include: {
      listing: { select: { title: true, game: true, priceCentavos: true } },
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
    },
    orderBy: [{ completedAt: "desc" }, { updatedAt: "desc" }],
  });

  return rows.map((r) => ({
    id: r.id,
    listingTitle: r.listing.title,
    game: r.listing.game,
    buyerName: r.buyer.profile?.displayName ?? r.buyer.profile?.username ?? "Buyer",
    sellerName: r.seller.profile?.displayName ?? r.seller.profile?.username ?? "Seller",
    agreedAmountCentavos: r.agreedAmountCentavos ?? r.listing.priceCentavos,
    midmanFeeCentavos: r.midmanFeeCentavos ?? 0,
    completedAt: (r.completedAt ?? r.updatedAt).toISOString(),
  }));
}
