import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { prisma } from "@/lib/prisma";

const idSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ conversationId: string }> },
) {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { conversationId } = await context.params;
  if (!idSchema.safeParse(conversationId).success) {
    return NextResponse.json({ error: "Invalid conversation ID" }, { status: 400 });
  }

  const member = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    select: { id: true },
  });
  if (!member) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const latest = await prisma.transactionProposal.findFirst({
    where: { conversationId },
    orderBy: { createdAt: "desc" },
    include: {
      transaction: { select: { id: true, status: true } },
      midmanProfile: { select: { displayName: true, feeDescription: true } },
      buyer: { select: { profile: { select: { displayName: true, username: true } } } },
      seller: { select: { profile: { select: { displayName: true, username: true } } } },
    },
  });

  return NextResponse.json(
    {
      latestProposal: latest
        ? {
            id: latest.id,
            status: latest.status,
            transactionType: latest.transactionType,
            midmanProfileId: latest.midmanProfileId,
            midmanName: latest.midmanProfile.displayName,
            midmanFee: latest.midmanProfile.feeDescription,
            agreedPriceCentavos: latest.agreedPriceCentavos,
            midmanFeeCentavos: latest.midmanFeeCentavos,
            feePayer: latest.feePayer,
            sellerFeeMode: latest.sellerFeeMode,
            buyerId: latest.buyerId,
            sellerId: latest.sellerId,
            buyerName: latest.buyer.profile?.displayName ?? latest.buyer.profile?.username ?? "Buyer",
            sellerName: latest.seller.profile?.displayName ?? latest.seller.profile?.username ?? "Seller",
            buyerAccepted: Boolean(latest.buyerAcceptedAt),
            sellerAccepted: Boolean(latest.sellerAcceptedAt),
            proposedById: latest.proposedById,
            transactionId:
              latest.transaction && !["CANCELLED", "COMPLETED"].includes(latest.transaction.status)
                ? latest.transaction.id
                : null,
          }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
