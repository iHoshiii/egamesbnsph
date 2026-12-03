import "server-only";
import { prisma } from "@/lib/prisma";
import { verifyStorageObjectExists } from "./storage-verify.service";
import type { ReportTargetType } from "@/generated/prisma/enums";

export interface ReportProofInput {
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
}

function formatDealReason(transactionId: string, listingTitle: string, reason: string) {
  const prefix = `[Deal ${transactionId.slice(0, 8)}: ${listingTitle}]`;
  return reason ? `${prefix} ${reason}` : prefix;
}

export async function createReport(
  reporterId: string,
  targetType: ReportTargetType,
  targetId: string,
  reason: string,
  transactionId?: string,
  proof?: ReportProofInput,
) {
  let finalReason = reason;

  if (proof && !proof.storagePath.startsWith(`${reporterId}/`)) {
    throw new Error("Invalid proof ownership path.");
  }
  if (proof) {
    await verifyStorageObjectExists("private-disputes", proof.storagePath);
  }

  if (targetType === "USER") {
    if (targetId === reporterId) {
      throw new Error("You cannot report yourself.");
    }
    const [reporterMidman, adminRole, targetUser, targetMidman] = await Promise.all([
      prisma.midmanProfile.findUnique({
        where: { userId: reporterId },
        select: { verificationStatus: true },
      }),
      prisma.userRole.findUnique({
        where: { userId_role: { userId: reporterId, role: "ADMIN" } },
        select: { id: true },
      }),
      prisma.user.findUnique({ where: { id: targetId }, select: { id: true } }),
      prisma.midmanProfile.findUnique({
        where: { userId: targetId },
        select: { id: true },
      }),
    ]);

    if (!targetUser) throw new Error("Reported user not found.");

    if (targetMidman) {
      // Reporting a midman always requires proof from the user
      if (!proof) throw new Error("Proof file is required when reporting a midman.");
      if (transactionId) {
        const tx = await prisma.transaction.findUnique({
          where: { id: transactionId },
          select: {
            buyerId: true,
            sellerId: true,
            midmanProfile: { select: { userId: true } },
            listing: { select: { title: true } },
          },
        });
        if (!tx || (tx.buyerId !== reporterId && tx.sellerId !== reporterId)) {
          throw new Error("Only the buyer or seller can report the midman from this deal.");
        }
        if (tx.midmanProfile.userId !== targetId) {
          throw new Error("Reported midman is not assigned to this transaction.");
        }
        finalReason = formatDealReason(transactionId, tx.listing.title, reason);
      }
    } else {
      if (reporterMidman?.verificationStatus !== "VERIFIED" && !adminRole) {
        throw new Error("Only midman accounts can report a user.");
      }
      if (transactionId) {
        const tx = await prisma.transaction.findUnique({
          where: { id: transactionId },
          select: {
            buyerId: true,
            sellerId: true,
            midmanProfile: { select: { userId: true } },
            listing: { select: { title: true } },
          },
        });
        if (!tx || tx.midmanProfile.userId !== reporterId) {
          throw new Error("Only the assigned midman can report from this transaction.");
        }
        if (targetId !== tx.buyerId && targetId !== tx.sellerId) {
          throw new Error("Reported user is not part of this transaction.");
        }
        finalReason = formatDealReason(transactionId, tx.listing.title, reason);
      }
    }
  }

  return prisma.report.create({
    data: {
      reporterId,
      targetType,
      targetId,
      transactionId: transactionId ?? null,
      reason: finalReason,
      proofStoragePath: proof?.storagePath ?? null,
      status: "OPEN",
    },
  });
}

export async function getReportTargetLabels(
  reports: { targetType: ReportTargetType; targetId: string }[],
): Promise<Record<string, string>> {
  const userIds = Array.from(new Set(reports.filter((r) => r.targetType === "USER").map((r) => r.targetId)));
  const listingIds = Array.from(new Set(reports.filter((r) => r.targetType === "LISTING").map((r) => r.targetId)));

  const [users, midmen, listings] = await Promise.all([
    userIds.length > 0
      ? prisma.userProfile.findMany({
          where: { userId: { in: userIds } },
          select: { userId: true, displayName: true, username: true },
        })
      : [],
    userIds.length > 0
      ? prisma.midmanProfile.findMany({
          where: { userId: { in: userIds } },
          select: { userId: true, displayName: true },
        })
      : [],
    listingIds.length > 0
      ? prisma.listing.findMany({
          where: { id: { in: listingIds } },
          select: { id: true, title: true },
        })
      : [],
  ]);

  const midmanMap = new Map(midmen.map((m) => [m.userId, m.displayName]));
  const labels: Record<string, string> = {};
  for (const u of users) {
    const isMidman = midmanMap.has(u.userId);
    const name = midmanMap.get(u.userId) ?? u.displayName;
    labels[`USER:${u.userId}`] = isMidman
      ? `${name} (@${u.username}, Midman)`
      : `${name} (@${u.username})`;
  }
  for (const l of listings) {
    labels[`LISTING:${l.id}`] = l.title;
  }
  return labels;
}
