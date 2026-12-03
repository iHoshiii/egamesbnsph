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
    <div className="space-y-2.5 border-t border-border bg-card/95 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-foreground">
          {room.transactionType === "DIRECT_BUY"
            ? "Will the Seller surrender verification info to the Midman?"
            : "Who will surrender verification info to the Midman?"}
        </p>
        <span className={`text-[11px] font-medium ${status.conflict ? "text-destructive" : "text-muted-foreground"}`}>
          {status.conflict ? "Choices do not match" : `${status.votedCount}/2 voted`}
        </span>
      </div>

      <div className={`grid gap-2 ${options.length === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
        {options.map((opt) => (
          <Button
            key={opt.value}
            type="button"
            size="sm"
            variant={myVote === opt.value ? "default" : "outline"}
            disabled={busy}
            onClick={() => handleVote(opt.value)}
            className="h-auto min-w-0 flex-col gap-0.5 whitespace-normal px-3 py-2 text-center text-xs"
          >
            <span className="font-semibold">{opt.title}</span>
            <span className="text-[10px] font-normal opacity-80">{opt.sub}</span>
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
