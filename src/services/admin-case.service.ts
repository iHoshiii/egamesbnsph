import "server-only";
import { prisma } from "@/lib/prisma";
import { getSignedDisputeEvidenceUrl } from "./dispute.service";
import { createSignedReceiptUrl } from "./payment.service";
import { getAdminCaseSurrenders } from "./surrender-view.service";

export async function getOpenReportCount(): Promise<number> {
  return prisma.report.count({ where: { status: "OPEN" } });
}

async function fetchConversationMessages(conversationId: string) {
  const rows = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    include: {
      sender: { select: { id: true, profile: { select: { displayName: true, username: true } } } },
    },
  });
  return rows.map((m) => ({
    id: m.id,
    senderId: m.senderId,
    senderName: m.sender.profile?.displayName ?? m.sender.profile?.username ?? "User",
    body: m.body,
    createdAt: m.createdAt.toISOString(),
    unsentAt: m.unsentAt ? m.unsentAt.toISOString() : null,
  }));
}

export async function getAdminReportCase(reportId: string) {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: {
      reporter: { select: { id: true, email: true, profile: { select: { displayName: true, username: true } } } },
    },
  });
  if (!report) return null;

  const [proofUrl, targetUser, targetListing] = await Promise.all([
    report.proofStoragePath ? getSignedDisputeEvidenceUrl(report.proofStoragePath) : null,
    report.targetType === "USER"
      ? prisma.user.findUnique({
          where: { id: report.targetId },
          select: {
            id: true,
            email: true,
            profile: { select: { displayName: true, username: true, status: true } },
            midmanProfile: { select: { id: true, displayName: true, verificationStatus: true } },
          },
        })
      : null,
    report.targetType === "LISTING"
      ? prisma.listing.findUnique({
          where: { id: report.targetId },
          select: { id: true, title: true, status: true },
        })
      : null,
  ]);

  let linkedTxId = report.transactionId;
  // Also locate the latest shared transaction if a user reported a midman from their profile page
  if (!linkedTxId && report.targetType === "USER") {
    const shared = await prisma.transaction.findFirst({
      where: {
        OR: [
          { midmanProfile: { userId: report.targetId }, OR: [{ buyerId: report.reporterId }, { sellerId: report.reporterId }] },
          { midmanProfile: { userId: report.reporterId }, OR: [{ buyerId: report.targetId }, { sellerId: report.targetId }] },
        ],
      },
      orderBy: { updatedAt: "desc" },
      select: { id: true },
    });
    linkedTxId = shared?.id ?? null;
  }

  let transactionCase = null;
  if (linkedTxId) {
    const tx = await prisma.transaction.findUnique({
      where: { id: linkedTxId },
      include: {
        listing: { select: { id: true, title: true, priceCentavos: true } },
        proposal: { select: { conversationId: true } },
        buyer: { select: { id: true, profile: { select: { displayName: true, username: true } } } },
        seller: { select: { id: true, profile: { select: { displayName: true, username: true } } } },
        midmanProfile: { select: { id: true, userId: true, displayName: true } },
        events: { orderBy: { createdAt: "asc" } },
        payments: { orderBy: { createdAt: "asc" }, include: { receipts: true } },
      },
    });
    if (tx) {
      const buyerName = tx.buyer.profile?.displayName ?? tx.buyer.profile?.username ?? "Buyer";
      const sellerName = tx.seller.profile?.displayName ?? tx.seller.profile?.username ?? "Seller";
      const [txMessages, directMessages, payments, surrenders] = await Promise.all([
        fetchConversationMessages(tx.conversationId),
        tx.proposal?.conversationId ? fetchConversationMessages(tx.proposal.conversationId) : Promise.resolve([]),
        Promise.all(
          tx.payments.map(async (p) => ({
            id: p.id,
            purpose: p.purpose,
            amountCentavos: p.amountCentavos,
            status: p.status,
            paymentMethodLabel: p.paymentMethodLabel,
            referenceNumber: p.referenceNumber,
            payerName: p.payerId === tx.sellerId ? sellerName : p.payerId === tx.buyerId ? buyerName : "User",
            signedReceiptUrl: p.receipts[0] ? await createSignedReceiptUrl(p.receipts[0].storagePath) : null,
            createdAt: p.createdAt.toISOString(),
          })),
        ),
        getAdminCaseSurrenders(tx.id),
      ]);
      transactionCase = {
        id: tx.id,
        status: tx.status,
        transactionType: tx.transactionType,
        listingTitle: tx.listing.title,
        agreedAmountCentavos: tx.agreedAmountCentavos ?? tx.listing.priceCentavos,
        midmanFeeCentavos: tx.midmanFeeCentavos ?? 0,
        buyerName,
        sellerName,
        midmanName: tx.midmanProfile.displayName,
        txMessages,
        directMessages,
        payments,
        surrenders,
        events: tx.events.map((ev) => ({ id: ev.id, eventType: ev.eventType, summary: ev.summary, createdAt: ev.createdAt.toISOString() })),
      };
    }
  }

  return { report, proofUrl, targetUser, targetListing, transactionCase };
}
