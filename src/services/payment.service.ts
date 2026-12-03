import "server-only";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { calculatePaymentBreakdown } from "@/lib/utils/midman-fee";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";
import { downloadAndHashStorageObject } from "./storage-verify.service";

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
  if (!receipt.storagePath.startsWith(`${userId}/`) || receipt.storagePath.includes("..")) {
    throw new Error("Invalid receipt file ownership.");
  }

  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      listing: { select: { priceCentavos: true } },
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

  // Require the submitted amount to match the exact expected escrow or fee total
  const breakdown = calculatePaymentBreakdown({
    itemPriceCentavos:
      record.transactionType === "ACCOUNT_SWAP"
        ? 0
        : (record.agreedAmountCentavos ?? record.listing.priceCentavos),
    midmanFeeCentavos: record.midmanFeeCentavos ?? 0,
    feePayer: record.feePayer,
    sellerFeeMode: record.sellerFeeMode,
  });
  const expectedCentavos =
    purpose === "SELLER_FEE" ? breakdown.sellerFeeDueCentavos : breakdown.buyerTotalCentavos;
  if (expectedCentavos <= 0 || amountCentavos !== expectedCentavos) {
    throw new Error(`Payment amount must match the exact due total (${formatPhpFromCentavos(expectedCentavos)}).`);
  }

  const alreadySubmitted = record.payments.some(
    (p) => p.purpose === purpose && p.status !== "REJECTED",
  );
  if (alreadySubmitted) {
    throw new Error("A payment receipt for this item is already submitted or verified.");
  }

  // Verify the receipt actually exists in storage and hash bytes to catch reused screenshots
  const { sha256: receiptSha256 } = await downloadAndHashStorageObject("private-payments", receipt.storagePath);
  const cleanRef = referenceNumber.trim();
  const duplicateMatch = await prisma.payment.findFirst({
    where: {
      transactionId: { not: transactionId },
      status: { not: "REJECTED" },
      OR: [
        { receipts: { some: { receiptSha256 } } },
        ...(cleanRef.length >= 4 ? [{ referenceNumber: { equals: cleanRef, mode: "insensitive" as const } }] : []),
      ],
    },
    select: { transactionId: true, referenceNumber: true },
  });

  const actorLabel = purpose === "SELLER_FEE" ? "Seller" : "Buyer";
  const purposeLabel = purpose === "SELLER_FEE" ? "midman fee payment" : "payment";
  const via = paymentMethodLabel ? ` via ${paymentMethodLabel}` : "";
  const refSuffix = cleanRef ? ` (Ref: ${cleanRef})` : "";

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        transactionId,
        payerId: userId,
        purpose,
        paymentMethodLabel: paymentMethodLabel ?? null,
        amountCentavos,
        referenceNumber: cleanRef,
        status: "SUBMITTED",
        receipts: { create: { ...receipt, receiptSha256 } },
      },
    });
    if (record.status === "PAYMENT_PENDING") {
      await tx.transaction.update({ where: { id: transactionId }, data: { status: "PAYMENT_SUBMITTED" } });
    }
    await tx.transactionEvent.create({
      data: { transactionId, actorId: userId, eventType: "PAYMENT_SUBMITTED", summary: `${actorLabel} submitted ${purposeLabel} receipt${via}${refSuffix}.` },
    });
    await tx.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: userId,
        body: `Uploaded ${purposeLabel} receipt${via}${refSuffix}. Waiting for @${record.midmanProfile.displayName} verification.`,
      },
    });
    if (duplicateMatch) {
      await tx.message.create({
        data: {
          conversationId: record.conversationId,
          senderId: userId,
          body: `${SYSTEM_MESSAGE_PREFIX}SECURITY WARNING for @${record.midmanProfile.displayName}: This payment receipt or reference number matches another deal (#${duplicateMatch.transactionId.slice(0, 8)}). Verify the incoming transfer carefully before approving.`,
          createdAt: new Date(Date.now() + 10),
        },
      });
    }
    await tx.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: new Date() } });
    return payment;
  });
}

export { verifyPayment } from "./payment-verification.service";

export async function createSignedReceiptUrl(storagePath: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from("private-payments").createSignedUrl(storagePath, 300);
  if (error || !data) return null;
  return data.signedUrl;
}
