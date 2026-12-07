"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { isAdminUser } from "@/services/admin.service";
import {
  addScamBlacklistEntry,
  removeScamBlacklistEntry,
  searchScamBlacklist,
} from "@/services/blacklist.service";
import { purgeSurrenderFiles } from "@/services/surrender-purge.service";
import { expireStaleTransactions } from "@/services/stale-transaction.service";
import { processPayoutAutoComplete } from "@/services/payout-auto-complete.service";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { getRequestIp } from "@/lib/utils/request-ip";
import { toUserErrorMessage } from "@/lib/utils/user-error";

const blacklistSchema = z.object({
  valueType: z.enum(["GAME_ID", "GCASH_NUMBER", "FACEBOOK_URL", "USERNAME"]),
  displayValue: z.string().trim().min(3, "Enter at least 3 characters.").max(300),
  reason: z.string().trim().min(3, "Enter a brief reason.").max(500),
});

export async function searchScamBlacklistAction(query: string) {
  const ip = await getRequestIp();
  const rl = await checkPersistentRateLimit(`scam-check:${ip}`, 30, 60_000);
  if (!rl.allowed) return { error: "Too many searches. Wait a minute." };
  if (query.trim().length < 3) return { error: "Enter at least 3 characters to search." };
  try {
    return await searchScamBlacklist(query);
  } catch (err) {
    return { error: toUserErrorMessage(err, "Search failed. Please try again.") };
  }
}

export async function addBlacklistEntryAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = blacklistSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid entry." };
  try {
    await addScamBlacklistEntry(user.id, parsed.data.valueType, parsed.data.displayValue, parsed.data.reason);
    revalidatePath("/admin");
    revalidatePath("/scam-check");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not add entry. Please try again.") };
  }
}

export async function removeBlacklistEntryAction(id: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  if (!z.string().uuid().safeParse(id).success) return { error: "Invalid ID." };
  try {
    await removeScamBlacklistEntry(user.id, id);
    revalidatePath("/admin");
    revalidatePath("/scam-check");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not remove entry. Please try again.") };
  }
}

export async function purgeSurrenderFilesAction(surrenderId: string, reportId?: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  if (!z.string().uuid().safeParse(surrenderId).success) return { error: "Invalid ID." };
  try {
    await purgeSurrenderFiles(surrenderId, user.id);
    revalidatePath("/admin");
    if (reportId) revalidatePath(`/admin/reports/${reportId}`);
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not purge files. Please try again.") };
  }
}

export async function runAdminMaintenanceAction() {
  const user = await getCurrentSessionUser();
  if (!user || !(await isAdminUser(user.id))) return { error: "Admin privileges required." };
  try {
    const [staleRes, payoutRes] = await Promise.all([
      expireStaleTransactions(3),
      processPayoutAutoComplete(),
    ]);
    revalidatePath("/admin");
    revalidatePath("/marketplace");
    return { ok: true, expiredDeals: staleRes.expiredCount, completedPayouts: payoutRes.completedCount };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Maintenance failed. Please try again.") };
  }
}
