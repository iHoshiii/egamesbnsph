"use server";

import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  acknowledgeTransactionFlow,
  deleteCancelledTransaction,
  voteTransactionFeePayer,
} from "@/services/transaction-setup.service";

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
