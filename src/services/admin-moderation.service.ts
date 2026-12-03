import "server-only";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAdminUser } from "./admin.service";
import type { AccountStatus, MidmanVerificationStatus } from "@/generated/prisma/enums";

export async function moderateUserAccount(
  targetUserId: string,
  adminUserId: string,
  status: AccountStatus,
  reportId?: string,
) {
  await requireAdmin(adminUserId);
  if (targetUserId === adminUserId || (await isAdminUser(targetUserId))) {
    throw new Error("Admin accounts cannot be suspended or banned here.");
  }

  const profile = await prisma.userProfile.findUnique({
    where: { userId: targetUserId },
    select: { id: true },
  });
  if (!profile) throw new Error("User profile not found.");

  return prisma.$transaction(async (tx) => {
    await tx.userProfile.update({
      where: { userId: targetUserId },
      data: { status },
    });
    if (status === "SUSPENDED" || status === "BANNED") {
      await tx.listing.updateMany({
        where: { sellerId: targetUserId, status: "ACTIVE" },
        data: { status: "PAUSED" },
      });
      await tx.midmanProfile.updateMany({
        where: { userId: targetUserId },
        data: { availabilityStatus: "OFFLINE" },
      });
    }
    if (reportId) {
      await tx.report.updateMany({
        where: { id: reportId, status: "OPEN" },
        data: { status: "REVIEWED" },
      });
    }
    await tx.auditLog.create({
      data: {
        actorId: adminUserId,
        action: `USER_SET_${status}`,
        targetType: "USER",
        targetId: targetUserId,
        metadata: reportId ? `From report ${reportId}` : null,
      },
    });
  });
}

export async function moderateMidmanStatus(
  targetUserId: string,
  adminUserId: string,
  verificationStatus: MidmanVerificationStatus,
  reportId?: string,
) {
  await requireAdmin(adminUserId);
  const midman = await prisma.midmanProfile.findUnique({
    where: { userId: targetUserId },
    select: { id: true },
  });
  if (!midman) throw new Error("Midman profile not found.");

  return prisma.$transaction(async (tx) => {
    await tx.midmanProfile.update({
      where: { userId: targetUserId },
      data: {
        verificationStatus,
        ...(verificationStatus === "SUSPENDED" || verificationStatus === "REVOKED"
          ? { availabilityStatus: "OFFLINE" }
          : {}),
      },
    });
    if (reportId) {
      await tx.report.updateMany({
        where: { id: reportId, status: "OPEN" },
        data: { status: "REVIEWED" },
      });
    }
    await tx.auditLog.create({
      data: {
        actorId: adminUserId,
        action: `MIDMAN_SET_${verificationStatus}`,
        targetType: "MIDMAN",
        targetId: midman.id,
        metadata: reportId ? `From report ${reportId}` : null,
      },
    });
  });
}

export async function promoteUserToMidman(targetUserId: string, adminUserId: string) {
  await requireAdmin(adminUserId);
  const user = await prisma.user.findUnique({
    where: { id: targetUserId },
    include: { profile: { select: { displayName: true } }, midmanProfile: { select: { id: true } } },
  });
  if (!user) throw new Error("User not found.");

  return prisma.$transaction(async (tx) => {
    await tx.userRole.upsert({
      where: { userId_role: { userId: targetUserId, role: "MIDMAN" } },
      create: { userId: targetUserId, role: "MIDMAN" },
      update: {},
    });
    const profile = user.midmanProfile
      ? await tx.midmanProfile.update({
          where: { userId: targetUserId },
          data: { verificationStatus: "VERIFIED" },
        })
      : await tx.midmanProfile.create({
          data: {
            userId: targetUserId,
            displayName: user.profile?.displayName ?? "Midman",
            bio: "Official platform midman.",
            feeDescription: "Standard tiered midman fee.",
            verificationStatus: "VERIFIED",
            availabilityStatus: "AVAILABLE",
          },
        });
    await tx.auditLog.create({
      data: {
        actorId: adminUserId,
        action: "MIDMAN_PROMOTED",
        targetType: "MIDMAN",
        targetId: profile.id,
      },
    });
  });
}
