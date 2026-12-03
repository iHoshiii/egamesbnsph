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
    return { error: err instanceof Error ? err.message : "Failed to resolve dispute." };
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
    return { error: err instanceof Error ? err.message : "Moderation failed." };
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
    return { error: err instanceof Error ? err.message : "Report update failed." };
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
    return { error: err instanceof Error ? err.message : "User moderation failed." };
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
    return { error: err instanceof Error ? err.message : "Midman moderation failed." };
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
    return { error: err instanceof Error ? err.message : "Failed to promote user to midman." };
  }
}
