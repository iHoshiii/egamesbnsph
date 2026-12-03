import "server-only";
import { prisma } from "@/lib/prisma";
import { buildAdminUsageStats, type AdminUsageStatsMap } from "@/lib/utils/admin-usage";

export async function getAdminUsageStats(): Promise<AdminUsageStatsMap> {
  const now = new Date();
  const prevYearStart = new Date(now.getFullYear() - 1, 0, 1);

  const [users, listings, transactions, messages] = await Promise.all([
    prisma.user.findMany({
      where: { createdAt: { gte: prevYearStart } },
      select: { id: true, createdAt: true },
    }),
    prisma.listing.findMany({
      where: { createdAt: { gte: prevYearStart } },
      select: { sellerId: true, createdAt: true },
    }),
    prisma.transaction.findMany({
      where: {
        OR: [{ createdAt: { gte: prevYearStart } }, { completedAt: { gte: prevYearStart } }],
      },
      select: {
        buyerId: true,
        sellerId: true,
        status: true,
        midmanFeeCentavos: true,
        completedAt: true,
        createdAt: true,
      },
    }),
    prisma.message.findMany({
      where: { createdAt: { gte: prevYearStart } },
      select: { senderId: true, createdAt: true },
    }),
  ]);

  return buildAdminUsageStats({ users, listings, transactions, messages }, now);
}
