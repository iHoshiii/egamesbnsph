"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  markTransactionDone,
  midmanRespondAssignment,
} from "@/services/transaction-workflow.service";
import { submitPayment, verifyPayment } from "@/services/payment.service";
import {
  submitPaymentSchema,
  verifyPaymentSchema,
} from "@/lib/validations/transaction";
import { pesosToCentavos } from "@/lib/utils/currency";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { validateUploadFile } from "@/lib/validations/upload";
import { toUserErrorMessage } from "@/lib/utils/user-error";

export async function respondAssignmentAction(transactionId: string, accept: boolean, reason?: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  try {
    await midmanRespondAssignment(transactionId, user.id, accept, reason);
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not update the assignment. Please try again.") };
  }
}

export async function submitPaymentAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = submitPaymentSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid payment." };

  const rl = await checkPersistentRateLimit(`payment:${user.id}`, 5, 60_000);
  if (!rl.allowed) return { error: "Too many payment submissions. Wait a minute." };

  const uploadCheck = validateUploadFile({
    storagePath: parsed.data.storagePath,
    mimeType: parsed.data.mimeType,
    fileSizeBytes: parsed.data.fileSizeBytes,
  });
  if (!uploadCheck.success) {
    return { error: uploadCheck.error.issues[0]?.message ?? "Invalid receipt file." };
  }

  try {
    await submitPayment(
      parsed.data.transactionId,
      user.id,
      pesosToCentavos(parsed.data.amountPesos),
      parsed.data.referenceNumber,
      {
        storagePath: parsed.data.storagePath,
        mimeType: parsed.data.mimeType,
        fileSizeBytes: parsed.data.fileSizeBytes,
      },
      parsed.data.purpose,
      parsed.data.paymentMethodLabel,
    );
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not submit your payment. Please try again.") };
  }
}

export async function verifyPaymentAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = verifyPaymentSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  try {
    await verifyPayment(parsed.data.paymentId, user.id, parsed.data.decision, parsed.data.notes);
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not verify the payment. Please try again.") };
  }
}

export async function markTransactionDoneAction(transactionId: string) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  try {
    const result = await markTransactionDone(transactionId, user.id);
    if (result.completed) revalidatePath("/marketplace");
    return { ok: true, completed: result.completed };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not mark the transaction done. Please try again.") };
  }
}
