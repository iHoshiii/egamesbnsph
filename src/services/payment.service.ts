import "server-only";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";

interface ReceiptInput {
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
}

export async function submitPayment(
  transactionId: string,
  userId: string,
  amountCentavos: number,
  referenceNumber: string,
  receipt: ReceiptInput,
  purpose: "ESCROW" | "SELLER_FEE" = "ESCROW",
  paymentMethodLabel?: string,
) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      payments: { select: { purpose: true, status: true } },
      midmanProfile: { select: { displayName: true } },
    },
  });
  if (!record) throw new Error("Transaction not found.");
  if (!["PAYMENT_PENDING", "PAYMENT_SUBMITTED"].includes(record.status)) {
    throw new Error("Transaction is not awaiting payment.");
  }

  if (purpose === "ESCROW" && record.buyerId !== userId) {
    throw new Error("Only the buyer can submit the escrow payment.");
  }
  if (purpose === "SELLER_FEE") {
    if (record.sellerId !== userId) {
      throw new Error("Only the seller can submit the midman fee payment.");
    }
    const allowsSellerFee =
      (record.transactionType === "ACCOUNT_SWAP" && record.feePayer === "SPLIT") ||
      (record.feePayer === "SELLER" && record.sellerFeeMode === "PAY_DIRECT");
    if (!allowsSellerFee) {
      throw new Error("This transaction does not require a direct seller fee payment.");
    }
  }

  const alreadySubmitted = record.payments.some(
    (p) => p.purpose === purpose && p.status !== "REJECTED",
  );
  if (alreadySubmitted) {
    throw new Error("A payment receipt for this item is already submitted or verified.");
  }

  const actorLabel = purpose === "SELLER_FEE" ? "Seller" : "Buyer";
  const purposeLabel = purpose === "SELLER_FEE" ? "midman fee payment" : "payment";
  const via = paymentMethodLabel ? ` via ${paymentMethodLabel}` : "";
  const refSuffix = referenceNumber ? ` (Ref: ${referenceNumber})` : "";

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        transactionId,
        payerId: userId,
        purpose,
        paymentMethodLabel: paymentMethodLabel ?? null,
        amountCentavos,
        referenceNumber,
        status: "SUBMITTED",
        receipts: { create: receipt },
      },
    });
    if (record.status === "PAYMENT_PENDING") {
      await tx.transaction.update({
        where: { id: transactionId },
        data: { status: "PAYMENT_SUBMITTED" },
      });
    }
    await tx.transactionEvent.create({
      data: {
        transactionId,
        actorId: userId,
        eventType: "PAYMENT_SUBMITTED",
        summary: `${actorLabel} submitted ${purposeLabel} receipt${via}${refSuffix}.`,
      },
    });
    await tx.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: userId,
        body: `Uploaded ${purposeLabel} receipt${via}${refSuffix}. Waiting for @${record.midmanProfile.displayName} verification.`,
      },
    });
    await tx.conversation.update({
      where: { id: record.conversationId },
      data: { updatedAt: new Date() },
    });
    return payment;
  });
}

export { verifyPayment } from "./payment-verification.service";

export async function createSignedReceiptUrl(storagePath: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("private-payments")
    .createSignedUrl(storagePath, 300);
  if (error || !data) return null;
  return data.signedUrl;
}
