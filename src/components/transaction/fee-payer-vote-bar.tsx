"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import { postTransactionAction } from "@/lib/transaction-action-client";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { calculatePaymentBreakdown } from "@/lib/utils/midman-fee";
import { evaluateFeeVotes, type FeeVoteChoice } from "@/lib/utils/setup-votes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TransactionRoomState } from "@/types/transaction";

interface FeePayerVoteBarProps {
  room: TransactionRoomState;
  currentUserId: string;
  onMutated: () => void;
}

export function FeePayerVoteBar({ room, currentUserId, onMutated }: FeePayerVoteBarProps) {
  const [busy, setBusy] = useState(false);

  const canAct = !room.isMidman && (room.isBuyer || room.isSeller);
  const parties: [string, string] = [room.buyerId, room.sellerId];
  const itemPrice = room.agreedAmountCentavos ?? room.listingPriceCentavos;
  const fee = room.midmanFeeCentavos ?? 0;

  async function submitFeeVote(choice: FeeVoteChoice) {
    setBusy(true);
    const res = await postTransactionAction({ action: "vote_fee_payer", transactionId: room.id, choice });
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    onMutated();
  }

  const ev = evaluateFeeVotes(room.feeVotes, parties);
  const myVote = room.feeVotes[currentUserId] ?? null;
  const buyerTotal = calculatePaymentBreakdown({ itemPriceCentavos: itemPrice, midmanFeeCentavos: fee, feePayer: "BUYER" }).buyerTotalCentavos;
  const canDeductFull = itemPrice >= fee;
  const deductPayout = calculatePaymentBreakdown({ itemPriceCentavos: itemPrice, midmanFeeCentavos: fee, feePayer: "SELLER", sellerFeeMode: "DEDUCT_FROM_PAYMENT" }).sellerPayoutCentavos;
  const splitBd = calculatePaymentBreakdown({ itemPriceCentavos: itemPrice, midmanFeeCentavos: fee, feePayer: "SPLIT" });
  const splitHalf = formatPhpFromCentavos(Math.ceil(fee / 2));
  const isSwapOnly = room.transactionType === "ACCOUNT_SWAP";
  const isSwapCash = room.transactionType === "SWAP_WITH_CASH";

  const opts: { id: FeeVoteChoice; title: string; sub: string }[] = isSwapOnly
    ? [
        { id: "BUYER", title: `${room.buyerName} Pays`, sub: `Full ${formatPhpFromCentavos(fee)} fee` },
        { id: "SELLER_PAY_DIRECT", title: `${room.sellerName} Pays`, sub: `Full ${formatPhpFromCentavos(fee)} fee` },
        { id: "SPLIT", title: "50/50 Split", sub: `${splitHalf} each` },
      ]
    : [
        {
          id: "BUYER",
          title: isSwapCash ? "Cash Adder Pays" : "Buyer Pays MM Fee",
          sub: `Adds fee: sends ${formatPhpFromCentavos(buyerTotal)}`,
        },
        canDeductFull
          ? {
              id: "SELLER_DEDUCT",
              title: isSwapCash ? "Cash Receiver Pays" : "Seller Pays MM Fee",
              sub: `Deducted: receives ${formatPhpFromCentavos(deductPayout)}`,
            }
          : {
              id: "SELLER_PAY_DIRECT",
              title: isSwapCash ? "Cash Receiver Pays" : "Seller Pays MM Fee",
              sub: `Pays ${formatPhpFromCentavos(fee)} directly`,
            },
        {
          id: "SPLIT",
          title: "50/50 Split",
          sub:
            splitBd.sellerFeeDueCentavos > 0
              ? `${isSwapCash ? "Adder" : "Buyer"} sends ${formatPhpFromCentavos(splitBd.buyerTotalCentavos)} · ${isSwapCash ? "Receiver" : "Seller"} pays ${formatPhpFromCentavos(splitBd.sellerFeeDueCentavos)}`
              : `${isSwapCash ? "Adder" : "Buyer"} sends ${formatPhpFromCentavos(splitBd.buyerTotalCentavos)} · ${isSwapCash ? "Receiver" : "Seller"} gets ${formatPhpFromCentavos(splitBd.sellerPayoutCentavos)}`,
        },
      ];

  return (
    <div className="space-y-2 border-t border-border bg-card/95 px-3 py-2.5 text-xs sm:px-4">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 flex-1 font-semibold text-foreground">
          Who pays the {formatPhpFromCentavos(fee)} midman fee?
        </p>
        <Badge variant={ev.conflict ? "destructive" : "secondary"} className="shrink-0">
          {ev.conflict ? "Mismatch (need 2/2)" : `${ev.votedCount}/2 voted`}
        </Badge>
      </div>
      {ev.conflict && (
        <p className="inline-flex items-center gap-1 text-destructive">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          Both parties must choose the exact same option (2/2).
        </p>
      )}
      {canAct ? (
        <div className={`grid gap-1 sm:gap-2 ${opts.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
          {opts.map((o) => (
            <Button
              key={o.id} size="sm" disabled={busy}
              variant={myVote === o.id ? "default" : "outline"}
              onClick={() => submitFeeVote(o.id)}
              className="h-auto min-w-0 flex-col whitespace-normal px-1.5 py-1.5 text-center leading-tight sm:px-3"
            >
              <span className="text-[10px] font-semibold sm:text-xs">{o.title}</span>
              <span className="text-[9px] opacity-80 sm:text-[10px]">{o.sub}</span>
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">Waiting for buyer and seller to agree on fee payer...</p>
      )}
    </div>
  );
}
