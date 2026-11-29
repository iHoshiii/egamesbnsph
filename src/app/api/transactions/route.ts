import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getUserTransactions } from "@/services/transaction.service";

export async function GET() {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const txs = await getUserTransactions(user.id);
  const items = txs.map((tx) => {
    const myMember = tx.conversation.members[0];
    const lastMsg = tx.conversation.messages[0];
    return {
      id: tx.id,
      listingTitle: tx.listing.title,
      role:
        tx.midmanProfile.userId === user.id
          ? "Midman"
          : tx.sellerId === user.id
            ? "Seller"
            : "Buyer",
      queuePosition: tx.queueEntry?.position ?? null,
      midmanName: tx.midmanProfile.displayName,
      status: tx.status,
      priceCentavos: tx.agreedAmountCentavos ?? tx.listing.priceCentavos,
      isUnread: Boolean(
        lastMsg &&
          lastMsg.senderId !== user.id &&
          (!myMember?.lastReadAt || lastMsg.createdAt > myMember.lastReadAt),
      ),
    };
  });

  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
