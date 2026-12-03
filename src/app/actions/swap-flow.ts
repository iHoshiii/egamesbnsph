"use server";

import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { submitSwapEmail, voteSwapHoldAccount } from "@/services/swap-flow.service";
import { advanceSwapStep } from "@/services/swap-flow-advance.service";
import { toUserErrorMessage } from "@/lib/utils/user-error";

const holdVoteSchema = z.object({
  transactionId: z.string().uuid(),
  targetUserId: z.string().uuid(),
});

const emailSchema = z.object({
  transactionId: z.string().uuid(),
  email: z.string().trim().email("Enter a valid email address."),
});

export async function voteSwapHoldAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = holdVoteSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid vote." };
  try {
    return await voteSwapHoldAccount(parsed.data.transactionId, user.id, parsed.data.targetUserId);
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not submit your vote. Please try again.") };
  }
}

export async function submitSwapEmailAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = emailSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid email." };
  try {
    return await submitSwapEmail(parsed.data.transactionId, user.id, parsed.data.email);
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not send email address. Please try again.") };
  }
}

export async function advanceSwapStepAction(transactionId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  if (!z.string().uuid().safeParse(transactionId).success) {
    return { error: "Invalid transaction ID." };
  }
  try {
    return await advanceSwapStep(transactionId, user.id);
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not confirm this step. Please try again.") };
  }
}
