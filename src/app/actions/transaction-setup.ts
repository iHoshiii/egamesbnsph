"use server";

import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  proceedTransactionSetup,
  voteTransactionFeePayer,
  voteTransactionRole,
} from "@/services/transaction-setup.service";

const roleVoteSchema = z.object({
  transactionId: z.string().uuid(),
  role: z.enum(["BUYER", "SELLER"]),
});

const feeVoteSchema = z.object({
  transactionId: z.string().uuid(),
  choice: z.enum(["BUYER", "SELLER_PAY_DIRECT", "SELLER_DEDUCT"]),
});

export async function voteRoleAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = roleVoteSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid role vote." };
  try {
    return await voteTransactionRole(parsed.data.transactionId, user.id, parsed.data.role);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to submit vote." };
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

export async function proceedTransactionAction(transactionId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  if (!z.string().uuid().safeParse(transactionId).success) return { error: "Invalid transaction ID." };
  try {
    return await proceedTransactionSetup(transactionId, user.id);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to start transaction." };
  }
}
