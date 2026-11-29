import "server-only";
import { prisma } from "@/lib/prisma";
import { createTransactionFromProposal } from "@/services/transaction.service";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { calculateMidmanFeeCentavos } from "@/lib/utils/midman-fee";

export interface ProposeMidmanInput {
  conversationId: string;
  proposedById: string;
  midmanProfileId: string;
  agreedPriceCentavos: number;
  proposerRole: "BUYER" | "SELLER";
}

export async function proposeMidman(input: ProposeMidmanInput) {
  const { conversationId, proposedById, midmanProfileId, agreedPriceCentavos, proposerRole } = input;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      listing: { select: { id: true, sellerId: true, status: true } },
      members: { select: { userId: true } },
    },
  });

  if (!conversation || !conversation.listing) throw new Error("Listing conversation not found.");
  if (conversation.listing.status !== "ACTIVE") throw new Error("This listing is no longer active.");

  const memberIds = conversation.members.map((m) => m.userId);
  if (!memberIds.includes(proposedById)) {
    throw new Error("You are not a participant in this conversation.");
  }

  const otherUserId = memberIds.find((id) => id !== proposedById);
  if (!otherUserId) throw new Error("Both buyer and seller must be in the conversation.");

  const buyerId = proposerRole === "BUYER" ? proposedById : otherUserId;
  const sellerId = proposerRole === "SELLER" ? proposedById : otherUserId;

  const midman = await prisma.midmanProfile.findUnique({
    where: { id: midmanProfileId },
    include: { feeTiers: { orderBy: { sortOrder: "asc" } } },
  });
  if (!midman || midman.verificationStatus !== "VERIFIED") {
    throw new Error("Selected midman is not currently verified.");
  }

  const midmanFeeCentavos = calculateMidmanFeeCentavos(agreedPriceCentavos, midman.feeTiers);
  const now = new Date();
  const isBuyerProposing = proposerRole === "BUYER";

  const proposalMsg = `Proposed midman ${midman.displayName} for ${formatPhpFromCentavos(agreedPriceCentavos)} (Fee: ${formatPhpFromCentavos(midmanFeeCentavos)}). Click Check above to verify roles and respond.`;

  return prisma.$transaction(async (tx) => {
    await tx.transactionProposal.updateMany({
      where: { conversationId, status: "PENDING" },
      data: { status: "SUPERSEDED" },
    });

    const created = await tx.transactionProposal.create({
      data: {
        conversationId,
        listingId: conversation.listing!.id,
        buyerId,
        sellerId,
        proposedById,
        midmanProfileId,
        agreedPriceCentavos,
        midmanFeeCentavos,
        status: "PENDING",
        buyerAcceptedAt: isBuyerProposing ? now : null,
        sellerAcceptedAt: isBuyerProposing ? null : now,
      },
      include: {
        midmanProfile: {
          select: { id: true, displayName: true, feeDescription: true, availabilityStatus: true, verificationStatus: true },
        },
      },
    });
    await tx.message.create({ data: { conversationId, senderId: proposedById, body: proposalMsg } });
    await tx.conversation.update({ where: { id: conversationId }, data: { updatedAt: now } });
    return created;
  });
}

export async function respondToProposal(
  proposalId: string,
  userId: string,
  decision: "ACCEPT" | "REJECT",
) {
  const proposal = await prisma.transactionProposal.findUnique({
    where: { id: proposalId },
    include: {
      listing: { select: { status: true } },
      midmanProfile: { select: { verificationStatus: true } },
    },
  });

  if (!proposal) throw new Error("Midman proposal not found.");
  if (proposal.status !== "PENDING") throw new Error("This proposal is no longer pending.");

  const isBuyer = proposal.buyerId === userId;
  const isSeller = proposal.sellerId === userId;
  if (!isBuyer && !isSeller) {
    throw new Error("Only the buyer or seller can respond to this proposal.");
  }

  if (decision === "REJECT") {
    const [declined] = await prisma.$transaction([
      prisma.transactionProposal.update({ where: { id: proposalId }, data: { status: "REJECTED" } }),
      prisma.message.create({ data: { conversationId: proposal.conversationId, senderId: userId, body: "Declined the midman proposal." } }),
      prisma.conversation.update({ where: { id: proposal.conversationId }, data: { updatedAt: new Date() } }),
    ]);
    return declined;
  }

  if (proposal.listing.status !== "ACTIVE") {
    await prisma.transactionProposal.update({ where: { id: proposalId }, data: { status: "EXPIRED" } });
    throw new Error("This listing is no longer available.");
  }
  if (proposal.midmanProfile.verificationStatus !== "VERIFIED") {
    throw new Error("Selected midman is no longer verified.");
  }

  const now = new Date();
  const buyerAcceptedAt = isBuyer ? (proposal.buyerAcceptedAt ?? now) : proposal.buyerAcceptedAt;
  const sellerAcceptedAt = isSeller ? (proposal.sellerAcceptedAt ?? now) : proposal.sellerAcceptedAt;
  const bothAccepted = Boolean(buyerAcceptedAt && sellerAcceptedAt);

  const updated = await prisma.transactionProposal.update({
    where: { id: proposalId },
    data: { buyerAcceptedAt, sellerAcceptedAt, status: bothAccepted ? "ACCEPTED" : "PENDING" },
  });

  if (bothAccepted) {
    try {
      await createTransactionFromProposal(updated.id);
      await prisma.$transaction([
        prisma.message.create({ data: { conversationId: proposal.conversationId, senderId: userId, body: "Accepted the midman proposal. Transaction room is ready." } }),
        prisma.conversation.update({ where: { id: proposal.conversationId }, data: { updatedAt: new Date() } }),
      ]);
    } catch (err) {
      await prisma.transactionProposal.update({ where: { id: proposalId }, data: { status: "EXPIRED" } });
      throw err;
    }
  }

  return updated;
}
