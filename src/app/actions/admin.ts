"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  moderateListing,
  resolveDispute,
  updateReportStatus,
} from "@/services/admin.service";
import {
  moderateMidmanStatus,
  moderateUserAccount,
  promoteUserToMidman,
} from "@/services/admin-moderation.service";
import { resolveDisputeSchema } from "@/lib/validations/trust";
import { toUserErrorMessage } from "@/lib/utils/user-error";
import type {
  AccountStatus,
  ListingStatus,
  MidmanVerificationStatus,
  ReportStatus,
} from "@/generated/prisma/enums";

export async function resolveDisputeAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = resolveDisputeSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid resolution." };

  try {
    await resolveDispute(
      parsed.data.disputeId,
      user.id,
      parsed.data.outcome,
      parsed.data.notes,
    );
    revalidatePath("/admin");
    revalidatePath("/transactions");
    revalidatePath("/marketplace");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not resolve this dispute. Please try again.") };
  }
}

export async function moderateListingAction(listingId: string, status: ListingStatus) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  try {
    await moderateListing(listingId, user.id, status);
    revalidatePath("/admin");
    revalidatePath("/marketplace");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not update listing status. Please try again.") };
  }
}

export async function updateReportStatusAction(reportId: string, status: ReportStatus) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  try {
    await updateReportStatus(reportId, user.id, status);
    revalidatePath("/admin");
    revalidatePath(`/admin/reports/${reportId}`);
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not update report status. Please try again.") };
  }
}

export async function moderateUserAccountAction(
  targetUserId: string,
  status: AccountStatus,
  reportId?: string,
) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  try {
    await moderateUserAccount(targetUserId, user.id, status, reportId);
    revalidatePath("/admin");
    if (reportId) revalidatePath(`/admin/reports/${reportId}`);
    revalidatePath("/marketplace");
    revalidatePath("/midmen");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not update user account status. Please try again.") };
  }
}

export async function moderateMidmanStatusAction(
  targetUserId: string,
  verificationStatus: MidmanVerificationStatus,
  reportId?: string,
) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  try {
    await moderateMidmanStatus(targetUserId, user.id, verificationStatus, reportId);
    revalidatePath("/admin");
    if (reportId) revalidatePath(`/admin/reports/${reportId}`);
    revalidatePath("/midmen");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not update midman status. Please try again.") };
  }
}

export async function promoteUserToMidmanAction(targetUserId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  try {
    await promoteUserToMidman(targetUserId, user.id);
    revalidatePath("/admin");
    revalidatePath("/midmen");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not promote user to midman. Please try again.") };
  }
}
