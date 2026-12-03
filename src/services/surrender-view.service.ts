import "server-only";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { createR2PresignedReadUrl, isR2Path } from "@/lib/r2";
import { reverseGeocodeLocation } from "@/lib/utils/reverse-geocode";
import { parseSurrenderVotes } from "@/lib/utils/surrender-flow";
import type {
  RoomSurrenderItem,
  RoomSurrenderState,
  SurrenderPrivateDetails,
  SurrenderResubmitDraft,
  SurrenderStageValue,
} from "@/types/surrender";

export async function createSignedSurrenderUrl(storagePath: string): Promise<string | null> {
  if (!storagePath) return null;
  if (isR2Path(storagePath)) {
    return createR2PresignedReadUrl(storagePath, 300);
  }
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("private-surrenders")
    .createSignedUrl(storagePath, 300);
  if (error || !data) return null;
  return data.signedUrl;
}

interface RawSurrenderRow {
  id: string;
  userId: string;
  fullName: string;
  idFrontPath: string;
  idBackPath: string;
  selfieWithIdPath: string;
  locationLat: number;
  locationLng: number;
  locationAccuracyM: number | null;
  locationCapturedAt: Date;
  locationTimezone: string | null;
  locationIpWarning: string | null;
  relative1FbUrl: string;
  relative1ConvoPath: string;
  relative2FbUrl: string;
  relative2ConvoPath: string;
  pledgeVideoPath: string;
  status: string;
  reviewNotes: string | null;
  updatedAt: Date;
  user?: { profile?: { displayName: string; username: string } | null };
}

async function signDetails(row: RawSurrenderRow): Promise<SurrenderPrivateDetails> {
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
  };
}

async function buildResubmitDraft(row: RawSurrenderRow): Promise<SurrenderResubmitDraft> {
  const locationLabel = await reverseGeocodeLocation(row.locationLat, row.locationLng);
  return {
    fullName: row.fullName,
    idFrontPath: row.idFrontPath,
    idBackPath: row.idBackPath,
    selfieWithIdPath: row.selfieWithIdPath,
    locationLat: row.locationLat,
    locationLng: row.locationLng,
    locationLabel,
    locationAccuracyM: row.locationAccuracyM,
    locationTimezone: row.locationTimezone,
    relative1FbUrl: row.relative1FbUrl,
    relative1ConvoPath: row.relative1ConvoPath,
    relative2FbUrl: row.relative2FbUrl,
    relative2ConvoPath: row.relative2ConvoPath,
    pledgeVideoPath: row.pledgeVideoPath,
  };
}

export async function buildRoomSurrenderState(params: {
  surrenderStage: string;
  surrenderVotes: unknown;
  surrenderRequiredUserIds: string[];
  surrenders: RawSurrenderRow[];
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  currentUserId?: string;
  canViewPrivate: boolean;
}): Promise<RoomSurrenderState> {
  const nameOf = (uid: string) =>
    uid === params.buyerId ? params.buyerName : uid === params.sellerId ? params.sellerName : "User";

  const submissions: RoomSurrenderItem[] = await Promise.all(
    params.surrenders.map(async (row) => {
      const canPrefillResubmit = row.status === "REJECTED" && params.currentUserId === row.userId;
      return {
        id: row.id,
        userId: row.userId,
        userName: row.user?.profile?.displayName ?? nameOf(row.userId),
        status: row.status,
        reviewNotes: row.reviewNotes,
        submittedAt: row.updatedAt.toISOString(),
        ...(params.canViewPrivate ? { details: await signDetails(row) } : {}),
        ...(canPrefillResubmit ? { resubmitDraft: await buildResubmitDraft(row) } : {}),
      };
    }),
  );

  return {
    stage: params.surrenderStage as SurrenderStageValue,
    votes: parseSurrenderVotes(params.surrenderVotes),
    requiredUserIds: params.surrenderRequiredUserIds,
    submissions,
  };
}

export async function getAdminCaseSurrenders(transactionId: string): Promise<RoomSurrenderItem[]> {
  const rows = await prisma.transactionSurrender.findMany({
    where: { transactionId },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { profile: { select: { displayName: true, username: true } } } } },
  });
  return Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      userId: row.userId,
      userName: row.user.profile?.displayName ?? row.user.profile?.username ?? "User",
      status: row.status,
      reviewNotes: row.reviewNotes,
      submittedAt: row.updatedAt.toISOString(),
      details: await signDetails(row),
    })),
  );
}
