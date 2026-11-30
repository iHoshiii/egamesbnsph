"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Wallet } from "lucide-react";
import { voteFeePayerAction } from "@/app/actions/transaction-setup";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { calculatePaymentBreakdown } from "@/lib/utils/midman-fee";
import { evaluateFeeVotes, type FeeVoteChoice } from "@/lib/utils/setup-votes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";

interface TransactionSetupCardProps {
  room: TransactionRoomState;
  currentUserId: string;
  onMutated: () => void;
}

export function TransactionSetupCard({ room, currentUserId, onMutated }: TransactionSetupCardProps) {
  const [busy, setBusy] = useState(false);

  if (room.setupStage === "WAITING_MIDMAN" || room.setupStage === "STARTED") return null;

  const canAct = !room.isMidman && (room.isBuyer || room.isSeller);
  const parties: [string, string] = [room.buyerId, room.sellerId];
  const itemPrice = room.agreedAmountCentavos ?? room.listingPriceCentavos;
  const fee = room.midmanFeeCentavos ?? 0;

  async function submitFeeVote(choice: FeeVoteChoice) {
    setBusy(true);
    const res = await voteFeePayerAction({ transactionId: room.id, choice });
    setBusy(false);
    if ("error" in res && typeof res.error === "string") { toast.error(res.error); return; }
    onMutated();
  }

  if (room.setupStage === "ACKNOWLEDGE_FLOW") {
    const ackCount = (room.buyerApproved ? 1 : 0) + (room.sellerApproved ? 1 : 0);
    const iConfirmed = (room.isBuyer && room.buyerApproved) || (room.isSeller && room.sellerApproved);
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/95 px-4 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${iConfirmed ? "text-emerald-500" : "text-cta"}`} />
          {room.isMidman
            ? "Waiting for buyer and seller to click Understand and Continue."
            : iConfirmed
              ? "You confirmed. Chat is unlocked while waiting for the other party."
              : "Read the midman's transaction flow below and click Understand and Continue."}
        </span>
        <Badge variant="secondary">{ackCount}/2 confirmed</Badge>
      </div>
    );
  }

  if (room.setupStage !== "FEE_PAYER_VOTE") return null;

  const ev = evaluateFeeVotes(room.feeVotes, parties);
  const myVote = room.feeVotes[currentUserId] ?? null;
  const buyerTotal = calculatePaymentBreakdown({ itemPriceCentavos: itemPrice, midmanFeeCentavos: fee, feePayer: "BUYER" }).buyerTotalCentavos;
  const deductPayout = calculatePaymentBreakdown({ itemPriceCentavos: itemPrice, midmanFeeCentavos: fee, feePayer: "SELLER", sellerFeeMode: "DEDUCT_FROM_PAYMENT" }).sellerPayoutCentavos;
  const opts: { id: FeeVoteChoice; title: string; sub: string }[] = [
    { id: "BUYER", title: "Buyer Pays MM Fee", sub: `Adds fee: Buyer sends ${formatPhpFromCentavos(buyerTotal)}` },
    { id: "SELLER_DEDUCT", title: "Seller Pays MM Fee", sub: `Deducted: Seller gets ${formatPhpFromCentavos(deductPayout)}` },
  ];

  return (
    <div className="space-y-2.5 border-b border-border bg-card/95 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <Wallet className="h-3.5 w-3.5 text-cta" />
          Who pays the {formatPhpFromCentavos(fee)} midman fee?
        </span>
        <Badge variant={ev.conflict ? "destructive" : "secondary"}>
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
        <div className="grid grid-cols-2 gap-2">
          {opts.map((o) => (
            <Button
              key={o.id} size="sm" disabled={busy}
              variant={myVote === o.id ? "default" : "outline"}
              onClick={() => submitFeeVote(o.id)}
              className="h-auto flex-col py-1.5 text-xs"
            >
              <span>{o.title}</span>
              <span className="text-[10px] opacity-80">{o.sub}</span>
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">Waiting for buyer and seller to agree on fee payer (2/2)...</p>
      )}
    </div>
  );
}
