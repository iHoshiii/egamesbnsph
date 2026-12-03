import "server-only";
import { prisma } from "@/lib/prisma";
import { calculateTransactionFeeCentavos } from "@/lib/utils/midman-fee";
import { buildProposalChatMessage } from "@/lib/utils/transaction-messages";

export { respondToProposal } from "./proposal-response.service";

import type { ProposeMidmanInput } from "@/types/messaging";
export type { ProposeMidmanInput };

export async function proposeMidman(input: ProposeMidmanInput) {
  const { conversationId, proposedById, midmanProfileId, transactionType, proposerRole } = input;
  const agreedPriceCentavos = transactionType === "ACCOUNT_SWAP" ? 0 : input.agreedPriceCentavos;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      listing: { select: { id: true, sellerId: true, status: true } },
      members: {
        select: {
          userId: true,
          user: { select: { profile: { select: { displayName: true, username: true } } } },
        },
      },
      proposals: {
        where: { status: "PENDING" },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { midmanProfile: { select: { displayName: true } } },
      },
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

  // Always lock sellerId to the listing owner on Direct Buy so roles cannot be spoofed
  const isDirectBuy = transactionType === "DIRECT_BUY";
  const sellerId = isDirectBuy
    ? conversation.listing.sellerId
    : proposerRole === "SELLER"
      ? proposedById
      : otherUserId;
  const buyerId = isDirectBuy
    ? (memberIds.find((id) => id !== sellerId) ?? otherUserId)
    : proposerRole === "BUYER"
      ? proposedById
      : otherUserId;
  const effectiveRole: "BUYER" | "SELLER" = proposedById === buyerId ? "BUYER" : "SELLER";

  const midman = await prisma.midmanProfile.findUnique({
    where: { id: midmanProfileId },
    include: { feeTiers: { orderBy: { sortOrder: "asc" } } },
  });
  if (!midman || midman.verificationStatus !== "VERIFIED") {
    throw new Error("Selected midman is not currently verified.");
  }

  const midmanFeeCentavos = calculateTransactionFeeCentavos({
    transactionType,
    priceCentavos: agreedPriceCentavos,
    tiers: midman.feeTiers,
    swapFeeCentavos: midman.swapFeeCentavos,
    swapWithCashFeeCentavos: midman.swapWithCashFeeCentavos,
  });
  const now = new Date();
  const isBuyerProposing = effectiveRole === "BUYER";

  const proposerMember = conversation.members.find((m) => m.userId === proposedById);
  const proposerName =
    proposerMember?.user.profile?.displayName ?? proposerMember?.user.profile?.username ?? "User";
  const prevPending = conversation.proposals[0] ?? null;
  const proposalMsg = buildProposalChatMessage({
    proposerName,
    proposerRole: effectiveRole,
    midmanProfileId,
    midmanName: midman.displayName,
    agreedPriceCentavos,
    midmanFeeCentavos,
    buyerId,
    previous: prevPending
      ? {
          midmanProfileId: prevPending.midmanProfileId,
          midmanName: prevPending.midmanProfile.displayName,
          agreedPriceCentavos: prevPending.agreedPriceCentavos,
          buyerId: prevPending.buyerId,
        }
      : null,
  });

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
        transactionType,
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
