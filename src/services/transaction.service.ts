import "server-only";
import { prisma } from "@/lib/prisma";
import { SYSTEM_MESSAGE_PREFIX } from "@/lib/utils/transaction-messages";

const WELCOME_MSG =
  `${SYSTEM_MESSAGE_PREFIX}Welcome to your transaction room! Your buyer, seller, and selected midman are now connected. Please wait for the midman to accept the assignment and provide instructions. Do not send passwords, OTPs, or recovery codes through this platform.`;

export async function createTransactionFromProposal(proposalId: string) {
  const existing = await prisma.transaction.findUnique({
    where: { proposalId },
    select: { id: true },
  });
  if (existing) return existing.id;

  const proposal = await prisma.transactionProposal.findUnique({
    where: { id: proposalId },
    include: {
      listing: { select: { id: true, priceCentavos: true } },
      midmanProfile: { select: { id: true, userId: true } },
    },
  });

  if (!proposal || proposal.status !== "ACCEPTED") {
    throw new Error("Proposal must be mutually accepted first.");
  }

  return prisma.$transaction(async (tx) => {
    // Atomically lock listing ACTIVE -> RESERVED so two buyers cannot claim it simultaneously
    const reserved = await tx.listing.updateMany({
      where: { id: proposal.listingId, status: "ACTIVE" },
      data: { status: "RESERVED" },
    });
    if (reserved.count === 0) {
      throw new Error("Listing is no longer available for a new transaction.");
    }

    await tx.transactionProposal.updateMany({
      where: { listingId: proposal.listingId, status: "PENDING", id: { not: proposal.id } },
      data: { status: "EXPIRED" },
    });

    const conv = await tx.conversation.create({
      data: {
        type: "TRANSACTION",
        listingId: proposal.listingId,
        members: {
          createMany: {
            data: [
              { userId: proposal.buyerId },
              { userId: proposal.sellerId },
              { userId: proposal.midmanProfile.userId },
            ],
          },
        },
        messages: {
          create: {
            senderId: proposal.midmanProfile.userId,
            body: WELCOME_MSG,
          },
        },
      },
    });

    const created = await tx.transaction.create({
      data: {
        listingId: proposal.listingId,
        proposalId: proposal.id,
        conversationId: conv.id,
        buyerId: proposal.buyerId,
        sellerId: proposal.sellerId,
        midmanProfileId: proposal.midmanProfileId,
        transactionType: proposal.transactionType,
        agreedAmountCentavos: proposal.transactionType === "ACCOUNT_SWAP" ? 0 : (proposal.agreedPriceCentavos ?? proposal.listing.priceCentavos),
        midmanFeeCentavos: proposal.midmanFeeCentavos,
        feePayer: proposal.feePayer,
        sellerFeeMode: proposal.sellerFeeMode,
        status: "MIDMAN_ASSIGNED",
        events: {
          create: {
            actorId: null,
            eventType: "ROOM_CREATED",
            summary: "Transaction room created after mutual midman agreement.",
          },
        },
      },
    });

    return created.id;
  });
}

export async function getUserTransactions(userId: string) {
  return prisma.transaction.findMany({
    where: {
      OR: [
        { buyerId: userId },
        { sellerId: userId },
        { midmanProfile: { userId } },
      ],
    },
    include: {
      listing: { select: { id: true, title: true, priceCentavos: true } },
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
      midmanProfile: { select: { displayName: true, userId: true } },
      queueEntry: { select: { position: true, status: true } },
      conversation: {
        select: {
          members: { where: { userId }, select: { lastReadAt: true } },
          messages: { orderBy: { createdAt: "desc" }, take: 1, select: { senderId: true, body: true, createdAt: true } },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getTransactionDetail(transactionId: string, userId: string) {
  const tx = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      listing: { select: { id: true, title: true, priceCentavos: true, status: true } },
      proposal: { select: { conversationId: true } },
      buyer: { select: { id: true, profile: { select: { displayName: true, username: true, avatarUrl: true } } } },
      seller: { select: { id: true, profile: { select: { displayName: true, username: true, avatarUrl: true } } } },
      midmanProfile: {
        include: {
          paymentMethods: true,
          user: { select: { profile: { select: { avatarUrl: true } } } },
        },
      },
      agreements: true,
      queueEntry: true,
      reviews: { include: { reviewer: { select: { profile: { select: { displayName: true, username: true } } } } }, orderBy: { createdAt: "asc" } },
      surrenders: { include: { user: { select: { profile: { select: { displayName: true, username: true } } } } }, orderBy: { createdAt: "asc" } },
      dispute: { include: { evidence: true } },
      events: { orderBy: { createdAt: "desc" }, take: 20 },
      payments: { orderBy: { createdAt: "desc" }, include: { receipts: true, verifications: true } },
      conversation: {
        include: {
          members: { select: { userId: true, lastReadAt: true } },
          messages: {
            orderBy: { createdAt: "asc" },
            include: { sender: { select: { id: true, profile: { select: { displayName: true, username: true } } } } },
          },
        },
      },
    },
  });

  if (!tx) return null;
  const isParticipant = tx.buyerId === userId || tx.sellerId === userId || tx.midmanProfile.userId === userId;
  return isParticipant ? tx : null;
}
