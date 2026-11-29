"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Play, Users, Wallet } from "lucide-react";
import { proceedTransactionAction, voteFeePayerAction, voteRoleAction } from "@/app/actions/transaction-setup";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { calculatePaymentBreakdown, formatFeePayerLabel } from "@/lib/utils/midman-fee";
import { evaluateFeeVotes, evaluateRoleVotes, type FeeVoteChoice, type RoleVoteChoice } from "@/lib/utils/setup-votes";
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

  async function run(action: Promise<object>, successMsg?: string) {
    setBusy(true);
    const res = await action;
    setBusy(false);
    if ("error" in res && typeof res.error === "string") { toast.error(res.error); return; }
    if (successMsg) toast.success(successMsg);
    onMutated();
  }

  if (room.setupStage === "ROLE_VOTE") {
    const ev = evaluateRoleVotes(room.roleVotes, parties);
    const myVote = room.roleVotes[currentUserId] ?? null;
    const otherId = parties.find((id) => id !== currentUserId);
    const otherVote = otherId ? (room.roleVotes[otherId] ?? null) : null;
    return (
      <div className="space-y-2.5 border-b border-border bg-card/95 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <Users className="h-3.5 w-3.5 text-cta" />Step 1: Confirm Buyer &amp; Seller
          </span>
          <Badge variant={ev.conflict ? "destructive" : "secondary"}>
            {ev.conflict ? "Conflict (need 2/2)" : `${ev.votedCount}/2 voted`}
          </Badge>
        </div>
        {ev.conflict && (
          <p className="inline-flex items-center gap-1 text-destructive">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            Both parties chose the same role. One must pick Buyer and one Seller.
          </p>
        )}
        {canAct ? (
          <div className="grid grid-cols-2 gap-2">
            {(["BUYER", "SELLER"] as RoleVoteChoice[]).map((r) => {
              const takenByOther = otherVote === r;
              return (
                <Button
                  key={r} size="sm" disabled={busy || takenByOther}
                  variant={myVote === r ? "default" : "outline"}
                  onClick={() => run(voteRoleAction({ transactionId: room.id, role: r }))}
                >
                  I am the {r === "BUYER" ? "Buyer" : "Seller"}{takenByOther ? " (Taken)" : ""}
                </Button>
              );
            })}
          </div>
        ) : (
          <p className="text-muted-foreground">Waiting for buyer and seller to confirm roles (2/2)...</p>
        )}
      </div>
    );
  }

  if (room.setupStage === "FEE_PAYER_VOTE") {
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
            Step 2: Who pays the {formatPhpFromCentavos(fee)} midman fee?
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
                onClick={() => run(voteFeePayerAction({ transactionId: room.id, choice: o.id }))}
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

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-emerald-500/10 px-4 py-3 text-xs">
      <div className="space-y-0.5">
        <p className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />Setup Confirmed (2/2)
        </p>
        <p className="text-muted-foreground">
          {room.buyerName} (Buyer) · {room.sellerName} (Seller) · {formatFeePayerLabel(room.feePayer, room.sellerFeeMode)}
        </p>
      </div>
      {canAct ? (
        <Button size="sm" disabled={busy} onClick={() => run(proceedTransactionAction(room.id), "Transaction started.")} className="gap-1.5">
          <Play className="h-3.5 w-3.5" />Proceed
        </Button>
      ) : (
        <Badge variant="secondary">Waiting for buyer or seller to click Proceed</Badge>
      )}
    </div>
  );
}
