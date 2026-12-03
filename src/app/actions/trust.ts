"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSessionUser } from "@/services/auth.service";
import { createReview } from "@/services/review.service";
import { addDisputeEvidence, openDispute } from "@/services/dispute.service";
import { createReport } from "@/services/report.service";
import {
  addEvidenceSchema,
  createReportSchema,
  createReviewSchema,
  openDisputeSchema,
} from "@/lib/validations/trust";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { validateUploadFile } from "@/lib/validations/upload";
import { toUserErrorMessage } from "@/lib/utils/user-error";

export async function createReviewAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const rl = await checkPersistentRateLimit(`review:${user.id}`, 5, 60_000);
  if (!rl.allowed) return { error: "Too many review attempts. Wait a minute." };
  const parsed = createReviewSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid review." };

  try {
    const review = await createReview(
      parsed.data.transactionId,
      user.id,
      parsed.data.rating,
      parsed.data.comment,
    );
    revalidatePath(`/transactions/${parsed.data.transactionId}`);
    revalidatePath("/midmen");
    revalidatePath(`/midmen/${review.midmanProfileId}`);
    return { vouchSlug: review.vouchSlug };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not submit your review. Please try again.") };
  }
}

export async function openDisputeAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const rl = await checkPersistentRateLimit(`dispute:${user.id}`, 5, 60_000);
  if (!rl.allowed) return { error: "Too many dispute requests. Wait a minute." };
  const parsed = openDisputeSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid dispute." };

  try {
    await openDispute(parsed.data.transactionId, user.id, parsed.data.reason);
    revalidatePath(`/transactions/${parsed.data.transactionId}`);
    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not open a dispute. Please try again.") };
  }
}

export async function addEvidenceAction(payload: unknown, transactionId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = addEvidenceSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid evidence." };

  const uploadCheck = validateUploadFile({
    storagePath: parsed.data.storagePath,
    mimeType: parsed.data.mimeType,
    fileSizeBytes: parsed.data.fileSizeBytes,
  });
  if (!uploadCheck.success) {
    return { error: uploadCheck.error.issues[0]?.message ?? "Invalid evidence file." };
  }

  try {
    await addDisputeEvidence(parsed.data.disputeId, user.id, {
      storagePath: parsed.data.storagePath,
      mimeType: parsed.data.mimeType,
      fileSizeBytes: parsed.data.fileSizeBytes,
      notes: parsed.data.notes,
    });
    revalidatePath(`/transactions/${transactionId}`);
    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not upload evidence. Please try again.") };
  }
}

export async function createReportAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = createReportSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid report." };

  const rl = await checkPersistentRateLimit(`report:${user.id}`, 5, 60_000);
  if (!rl.allowed) return { error: "Too many reports submitted. Wait a minute." };

  try {
    await createReport(
      user.id,
      parsed.data.targetType,
      parsed.data.targetId,
      parsed.data.reason,
      parsed.data.transactionId,
      parsed.data.proof,
    );
    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not submit your report. Please try again.") };
  }
}
