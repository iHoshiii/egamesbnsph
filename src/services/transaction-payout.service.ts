import "server-only";
import { prisma } from "@/lib/prisma";
import { encodeChatImageMessage } from "@/lib/utils/chat-image";
import { extractOwnedChatImagePath } from "@/lib/utils/chat-storage-path";
import { downloadAndHashStorageObject } from "./storage-verify.service";

import type { SellerPayoutDetails } from "@/types/transaction";
export type { SellerPayoutDetails };

function parsePayoutJson(raw: string | null): SellerPayoutDetails | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SellerPayoutDetails;
  } catch {
    return null;
  }
}

export async function submitSellerPayoutDetails(
  transactionId: string,
  sellerId: string,
  details: SellerPayoutDetails,
) {
  const record = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!record || record.sellerId !== sellerId || record.status !== "FULFILLMENT_PENDING") {
    throw new Error("Only the seller can submit payout details at this stage.");
  }

  const now = new Date();
  const lines = [
    `Payout Details (${details.methodName}):`,
    details.accountName ? `Account Name: ${details.accountName}` : "",
    details.accountNumber ? `Account Number: ${details.accountNumber}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data: { fulfillmentNotes: JSON.stringify(details), updatedAt: now },
    }),
    prisma.transactionEvent.create({
      data: {
        transactionId,
        actorId: sellerId,
        eventType: "SELLER_PAYOUT_SUBMITTED",
        summary: `Seller submitted ${details.methodName} payout details.`,
      },
    }),
    prisma.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: sellerId,
        body: details.qrCodeUrl ? encodeChatImageMessage(details.qrCodeUrl, lines) : lines,
      },
    }),
    prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: now } }),
  ]);
}

export async function sendMidmanPayoutReceipt(
  transactionId: string,
  midmanUserId: string,
  receiptUrl: string,
) {
  const record = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
      midmanProfile: { select: { userId: true } },
    },
  });
  if (!record || record.midmanProfile.userId !== midmanUserId || record.status !== "FULFILLMENT_PENDING") {
    throw new Error("Only the assigned midman can send the payout receipt.");
  }

  // Verify the payout receipt exists in chat-images owned by this midman and was not reused
  const objectPath = extractOwnedChatImagePath(receiptUrl, midmanUserId);
  const { sha256: payoutReceiptSha256 } = await downloadAndHashStorageObject("chat-images", objectPath);
  const reused = await prisma.transaction.findFirst({
    where: { id: { not: transactionId }, fulfillmentNotes: { contains: payoutReceiptSha256 } },
    select: { id: true },
  });
  if (reused) {
    throw new Error("This payout receipt image was already used in another transaction.");
  }

  const existing = parsePayoutJson(record.fulfillmentNotes) ?? {
    methodName: "Payout",
    accountName: "",
    accountNumber: "",
    qrCodeUrl: null,
  };
  const sellerName = record.seller.profile?.displayName ?? record.seller.profile?.username ?? "Seller";
  const now = new Date();

  return prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data: {
        fulfillmentNotes: JSON.stringify({
          ...existing,
          payoutReceiptUrl: receiptUrl,
          payoutReceiptSha256,
          payoutSentAt: now.toISOString(),
        }),
        updatedAt: now,
      },
    }),
    prisma.transactionEvent.create({
      data: {
        transactionId,
        actorId: midmanUserId,
        eventType: "PAYOUT_SENT",
        summary: "Midman uploaded payout receipt. Waiting for seller confirmation.",
      },
    }),
    prisma.message.create({
      data: {
        conversationId: record.conversationId,
        senderId: midmanUserId,
        body: encodeChatImageMessage(
          receiptUrl,
          `@${sellerName} I have sent your payment. Please confirm within 24 hours once received (or open a dispute if there is an issue).`,
        ),
      },
    }),
    prisma.conversation.update({ where: { id: record.conversationId }, data: { updatedAt: now } }),
  ]);
}
