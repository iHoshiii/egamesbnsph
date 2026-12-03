"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  acknowledgeTransactionFlow,
  deleteCancelledTransaction,
  voteTransactionFeePayer,
} from "@/services/transaction-setup.service";
import { midmanStopTransaction } from "@/services/transaction-terminate.service";
import { midmanForceReleaseGhosted } from "@/services/midman-override.service";
import { stopTransactionSchema } from "@/lib/validations/transaction";
import { toUserErrorMessage } from "@/lib/utils/user-error";

const feeVoteSchema = z.object({
  transactionId: z.string().uuid(),
  choice: z.enum(["BUYER", "SELLER_PAY_DIRECT", "SELLER_DEDUCT", "SPLIT"]),
});

export async function acknowledgeFlowAction(transactionId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  if (!z.string().uuid().safeParse(transactionId).success) {
    return { error: "Invalid transaction ID." };
  }
  try {
    return await acknowledgeTransactionFlow(transactionId, user.id);
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not confirm right now. Please try again.") };
  }
}

export async function voteFeePayerAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = feeVoteSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid fee payer vote." };
  try {
    return await voteTransactionFeePayer(parsed.data.transactionId, user.id, parsed.data.choice);
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not submit your vote. Please try again.") };
  }
}

export async function deleteCancelledTransactionAction(transactionId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  if (!z.string().uuid().safeParse(transactionId).success) {
    return { error: "Invalid transaction ID." };
  }
  try {
    return await deleteCancelledTransaction(transactionId, user.id);
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not delete this transaction. Please try again.") };
  }
}

export async function stopTransactionAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = stopTransactionSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid request." };
  }
  try {
    const res = await midmanStopTransaction(
      parsed.data.transactionId,
      user.id,
      parsed.data.outcome,
      parsed.data.suspectedUserId,
      parsed.data.note,
      parsed.data.proofUrl,
    );
    revalidatePath("/marketplace");
    if (parsed.data.outcome === "SCAM" && parsed.data.suspectedUserId) {
      revalidatePath("/admin");
    }
    return res;
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not stop this transaction. Please try again.") };
  }
}

const forceReleaseSchema = z.object({
  transactionId: z.string().uuid(),
  reason: z.string().trim().min(10, "Please explain the reason (at least 10 characters).").max(500),
  proofUrl: z.string().url("Please attach proof of handoff."),
});

export async function midmanForceReleaseAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = forceReleaseSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid request." };
  try {
    const res = await midmanForceReleaseGhosted(
      parsed.data.transactionId,
      user.id,
      parsed.data.reason,
      parsed.data.proofUrl,
    );
    if (res.completed) revalidatePath("/marketplace");
    return res;
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not force release right now. Please try again.") };
  }
}
