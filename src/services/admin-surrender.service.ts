import "server-only";
import { prisma } from "@/lib/prisma";
import { createSignedSurrenderUrl } from "@/services/surrender-view.service";
import { reverseGeocodeLocation } from "@/lib/utils/reverse-geocode";
import type { RoomSurrenderItem } from "@/types/surrender";

export interface AdminSurrenderSummaryRow {
  id: string;
  transactionId: string;
  userId: string;
  userName: string;
  username: string;
  fullName: string;
  roleLabel: "Seller" | "Buyer";
  listingTitle: string;
  midmanName: string;
  status: string;
  submittedAt: string;
}

export async function listAdminSurrenders(): Promise<AdminSurrenderSummaryRow[]> {
  const rows = await prisma.transactionSurrender.findMany({
    orderBy: { updatedAt: "desc" },
    take: 200,
    include: {
      user: { select: { profile: { select: { displayName: true, username: true } } } },
      transaction: {
        select: {
          buyerId: true,
          listing: { select: { title: true } },
          midmanProfile: { select: { displayName: true } },
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    transactionId: row.transactionId,
    userId: row.userId,
    userName: row.user.profile?.displayName ?? row.user.profile?.username ?? "User",
    username: row.user.profile?.username ?? "user",
    fullName: row.fullName,
    roleLabel: row.userId === row.transaction.buyerId ? "Buyer" : "Seller",
    listingTitle: row.transaction.listing.title,
    midmanName: row.transaction.midmanProfile.displayName,
    status: row.status,
    submittedAt: row.updatedAt.toISOString(),
  }));
}

export async function getAdminSurrenderDetailById(surrenderId: string): Promise<RoomSurrenderItem | null> {
  const row = await prisma.transactionSurrender.findUnique({
    where: { id: surrenderId },
    include: {
      user: { select: { profile: { select: { displayName: true, username: true } } } },
    },
  });
  if (!row) return null;

  const [idFrontUrl, idBackUrl, selfieWithIdUrl, relative1ConvoUrl, relative2ConvoUrl, pledgeVideoUrl, locationLabel] =
    await Promise.all([
      createSignedSurrenderUrl(row.idFrontPath),
      createSignedSurrenderUrl(row.idBackPath),
      createSignedSurrenderUrl(row.selfieWithIdPath),
      createSignedSurrenderUrl(row.relative1ConvoPath),
      createSignedSurrenderUrl(row.relative2ConvoPath),
      createSignedSurrenderUrl(row.pledgeVideoPath),
      reverseGeocodeLocation(row.locationLat, row.locationLng),
    ]);

  return {
    id: row.id,
    userId: row.userId,
    userName: row.user.profile?.displayName ?? row.user.profile?.username ?? "User",
    status: row.status,
    reviewNotes: row.reviewNotes,
    submittedAt: row.updatedAt.toISOString(),
    details: {
      fullName: row.fullName,
      idFrontUrl,
      idBackUrl,
      selfieWithIdUrl,
      locationLat: row.locationLat,
      locationLng: row.locationLng,
      locationLabel,
      locationAccuracyM: row.locationAccuracyM,
      locationCapturedAt: row.locationCapturedAt.toISOString(),
      locationTimezone: row.locationTimezone,
      locationIpWarning: row.locationIpWarning,
      relative1FbUrl: row.relative1FbUrl,
      relative1ConvoUrl,
      relative2FbUrl: row.relative2FbUrl,
      relative2ConvoUrl,
      pledgeVideoUrl,
    },
  };
}
