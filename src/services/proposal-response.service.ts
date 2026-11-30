import "server-only";
import { prisma } from "@/lib/prisma";
import { createTransactionFromProposal } from "@/services/transaction.service";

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
