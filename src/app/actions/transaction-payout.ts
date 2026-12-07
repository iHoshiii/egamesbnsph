"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { confirmSellerPayoutReceived } from "@/services/transaction-complete.service";
import {
  sendMidmanPayoutReceipt,
  submitSellerPayoutDetails,
} from "@/services/transaction-payout.service";
import { toUserErrorMessage } from "@/lib/utils/user-error";

const sellerPayoutSchema = z
  .object({
    transactionId: z.string().uuid(),
    methodName: z.string().trim().min(2).max(60),
    accountName: z.string().trim().max(100).optional().default(""),
    accountNumber: z.string().trim().max(120).optional().default(""),
    qrCodeUrl: z.string().url().nullable().optional().default(null),
  })
  .refine((d) => Boolean(d.qrCodeUrl) || d.accountNumber.trim().length >= 3, {
    message: "Enter your account number or upload a QR photo.",
  });

const sendReceiptSchema = z.object({
  transactionId: z.string().uuid(),
  receiptUrl: z.string().url("Please upload or capture the payout receipt."),
});

export async function submitSellerPayoutAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = sellerPayoutSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid payout details." };

  try {
    await submitSellerPayoutDetails(parsed.data.transactionId, user.id, {
      methodName: parsed.data.methodName,
      accountName: parsed.data.accountName,
      accountNumber: parsed.data.accountNumber,
      qrCodeUrl: parsed.data.qrCodeUrl ?? null,
    });
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not send payout details. Please try again.") };
  }
}

export async function sendMidmanPayoutReceiptAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = sendReceiptSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid payout receipt." };

  try {
    await sendMidmanPayoutReceipt(parsed.data.transactionId, user.id, parsed.data.receiptUrl);
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not send payout receipt. Please try again.") };
  }
}

export async function confirmSellerPayoutReceivedAction(transactionId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  try {
    await confirmSellerPayoutReceived(transactionId, user.id);
    revalidatePath("/marketplace");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not confirm payout. Please try again.") };
  }
}
