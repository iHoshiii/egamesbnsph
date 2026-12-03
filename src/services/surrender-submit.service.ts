import "server-only";
import { prisma } from "@/lib/prisma";
import { isR2Path, stripR2Prefix, verifyR2ObjectExists } from "@/lib/r2";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";
import { verifyStorageObjectExists } from "./storage-verify.service";

export interface SubmitSurrenderInput {
  transactionId: string;
  fullName: string;
  idFrontPath: string;
  idBackPath: string;
  selfieWithIdPath: string;
  locationLat: number;
  locationLng: number;
  locationAccuracyM?: number | null;
  locationTimezone?: string | null;
  locationIpWarning?: string | null;
  relative1FbUrl: string;
  relative1ConvoPath: string;
  relative2FbUrl: string;
  relative2ConvoPath: string;
  pledgeVideoPath: string;
}

export async function submitSurrenderInfo(userId: string, input: SubmitSurrenderInput) {
  const paths = [
    input.idFrontPath, input.idBackPath, input.selfieWithIdPath,
    input.relative1ConvoPath, input.relative2ConvoPath, input.pledgeVideoPath,
  ];
  if (paths.some((p) => !stripR2Prefix(p).startsWith(`${userId}/`))) {
    throw new Error("Invalid file ownership path.");
  }

  const tx = await prisma.transaction.findUnique({
    where: { id: input.transactionId },
    include: {
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
      midmanProfile: { select: { userId: true, displayName: true } },
      surrenders: { select: { userId: true, status: true } },
    },
  });
  if (!tx || tx.status !== "PAYMENT_VERIFIED" || !["AWAITING_SUBMISSION", "AWAITING_REVIEW"].includes(tx.surrenderStage)) {
    throw new Error("Info surrender is not open for this transaction.");
  }
  if (!tx.surrenderRequiredUserIds.includes(userId)) {
    throw new Error("You are not required to submit surrender info for this deal.");
  }
  const existing = tx.surrenders.find((s) => s.userId === userId);
  if (existing && existing.status !== "REJECTED") {
    throw new Error("Submitted verification info cannot be edited or deleted unless the midman requests resubmission.");
  }
  await Promise.all(
    paths.map((p) => (isR2Path(p) ? verifyR2ObjectExists(p) : verifyStorageObjectExists("private-surrenders", p))),
  );

  const submitterName =
    userId === tx.buyerId
      ? tx.buyer.profile?.displayName ?? tx.buyer.profile?.username ?? "Buyer"
      : tx.seller.profile?.displayName ?? tx.seller.profile?.username ?? "Seller";
  const now = new Date();
  const submittedIds = new Set(tx.surrenders.filter((s) => s.status !== "REJECTED").map((s) => s.userId));
  submittedIds.add(userId);
  const allSubmitted = tx.surrenderRequiredUserIds.every((id) => submittedIds.has(id));

  const payload = {
    fullName: input.fullName,
    idFrontPath: input.idFrontPath,
    idBackPath: input.idBackPath,
    selfieWithIdPath: input.selfieWithIdPath,
    locationLat: input.locationLat,
    locationLng: input.locationLng,
    locationAccuracyM: input.locationAccuracyM ?? null,
    locationCapturedAt: now,
    locationTimezone: input.locationTimezone ?? null,
    locationIpWarning: input.locationIpWarning ?? null,
    relative1FbUrl: input.relative1FbUrl,
    relative1ConvoPath: input.relative1ConvoPath,
    relative2FbUrl: input.relative2FbUrl,
    relative2ConvoPath: input.relative2ConvoPath,
    pledgeVideoPath: input.pledgeVideoPath,
    status: "SUBMITTED",
    reviewNotes: null,
  };

  await prisma.$transaction([
    prisma.transactionSurrender.upsert({
      where: { transactionId_userId: { transactionId: input.transactionId, userId } },
      create: { transactionId: input.transactionId, userId, ...payload },
      update: { ...payload, reviewedById: null, reviewedAt: null },
    }),
    prisma.transaction.update({
      where: { id: input.transactionId },
      data: { surrenderStage: allSubmitted ? "AWAITING_REVIEW" : "AWAITING_SUBMISSION" },
    }),
    prisma.message.create({
      data: {
        conversationId: tx.conversationId,
        senderId: userId,
        body: `${SYSTEM_MESSAGE_PREFIX}@${submitterName} submitted verification info privately to @${tx.midmanProfile.displayName} for review.`,
        createdAt: now,
      },
    }),
    prisma.conversation.update({ where: { id: tx.conversationId }, data: { updatedAt: now } }),
    prisma.transactionEvent.create({
      data: { transactionId: input.transactionId, actorId: userId, eventType: "SURRENDER_SUBMITTED", summary: `@${submitterName} submitted verification info.` },
    }),
  ]);
  return { ok: true };
}
