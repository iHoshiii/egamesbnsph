"use client";

import { useState } from "react";
import { toast } from "sonner";
import { voteSurrenderAction } from "@/app/actions/surrender";
import { evaluateSurrenderVotes } from "@/lib/utils/surrender-flow";
import { Button } from "@/components/ui/button";
import type { SurrenderVoteChoice } from "@/types/surrender";
import type { TransactionRoomState } from "@/types/transaction";

interface SurrenderVoteBarProps {
  room: TransactionRoomState;
  currentUserId: string;
  onMutated: () => void;
}

export function SurrenderVoteBar({ room, currentUserId, onMutated }: SurrenderVoteBarProps) {
  const [busy, setBusy] = useState(false);

  if (room.isMidman) return null;

  const votes = room.surrender.votes;
  const myVote = votes[currentUserId] ?? null;
  const status = evaluateSurrenderVotes(votes, room.buyerId, room.sellerId, room.transactionType);

  const options: { value: SurrenderVoteChoice; title: string; sub: string }[] =
    room.transactionType === "DIRECT_BUY"
      ? [
          { value: "SELLER", title: `${room.sellerName} surrenders info`, sub: "Private to Midman only" },
          { value: "NONE", title: "Skip", sub: "Proceed without surrender" },
        ]
      : [
          { value: "BOTH", title: "Both surrender info", sub: "Both send privately to Midman" },
          { value: "BUYER", title: `Only ${room.buyerName}`, sub: "Sends info to Midman" },
          { value: "SELLER", title: `Only ${room.sellerName}`, sub: "Sends info to Midman" },
          { value: "NONE", title: "Skip", sub: "No surrender needed" },
        ];

  async function handleVote(choice: SurrenderVoteChoice) {
    if (busy) return;
    setBusy(true);
    const res = await voteSurrenderAction({ transactionId: room.id, choice });
    setBusy(false);
    if ("error" in res && typeof res.error === "string") {
      toast.error(res.error);
      return;
    }
    onMutated();
  }

  return (
    <div className="space-y-1.5 border-t border-border bg-card/95 px-2.5 py-2 text-xs sm:space-y-2 sm:px-4 sm:py-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 flex-1 truncate text-[11px] font-semibold text-foreground sm:text-xs">
          {room.transactionType === "DIRECT_BUY"
            ? "Will the Seller surrender verification info to the Midman?"
            : "Who will surrender verification info to the Midman?"}
        </p>
        <span className={`shrink-0 text-[10px] font-medium sm:text-[11px] ${status.conflict ? "text-destructive" : "text-muted-foreground"}`}>
          {status.conflict ? "Mismatch" : `${status.votedCount}/2 voted`}
        </span>
      </div>

      <div className={`grid gap-1 sm:gap-2 ${options.length === 2 ? "grid-cols-2" : "grid-cols-4"}`}>
        {options.map((opt) => (
          <Button
            key={opt.value}
            type="button"
            size="sm"
            variant={myVote === opt.value ? "default" : "outline"}
            disabled={busy}
            onClick={() => handleVote(opt.value)}
            className="h-auto min-w-0 flex-col gap-0.5 whitespace-normal px-1 py-1.5 text-center leading-tight sm:px-3 sm:py-2"
          >
            <span className="text-[10px] font-semibold sm:text-xs">{opt.title}</span>
            <span className="hidden text-[10px] font-normal opacity-80 sm:inline">{opt.sub}</span>
          </Button>
        ))}
      </div>

      {status.conflict && (
        <p className="text-[11px] text-destructive">
          Both parties must select the same option to continue.
        </p>
      )}
    </div>
  );
}
