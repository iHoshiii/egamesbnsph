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
      transaction: { select: { id: true } },
      midmanProfile: { select: { displayName: true, feeDescription: true } },
    },
  });

  return NextResponse.json(
    {
      latestProposal: latest
        ? {
            id: latest.id,
            status: latest.status,
            midmanName: latest.midmanProfile.displayName,
            midmanFee: latest.midmanProfile.feeDescription,
            buyerAccepted: Boolean(latest.buyerAcceptedAt),
            sellerAccepted: Boolean(latest.sellerAcceptedAt),
            proposedById: latest.proposedById,
            transactionId: latest.transaction?.id ?? null,
          }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
