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
import { stopTransactionSchema } from "@/lib/validations/transaction";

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
    return { error: err instanceof Error ? err.message : "Failed to confirm." };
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
    return { error: err instanceof Error ? err.message : "Failed to submit vote." };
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
    return { error: err instanceof Error ? err.message : "Failed to delete transaction." };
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
    return { error: err instanceof Error ? err.message : "Failed to stop transaction." };
  }
}
