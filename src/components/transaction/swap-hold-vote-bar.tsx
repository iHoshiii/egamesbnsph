"use client";

import { AlertCircle, ArrowLeftRight } from "lucide-react";
import { evaluateHoldVotes } from "@/lib/utils/swap-flow";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TransactionRoomState } from "@/types/transaction";

interface SwapHoldVoteBarProps {
  room: TransactionRoomState;
  currentUserId: string;
  holdVotes: Record<string, string>;
  busy: boolean;
  onVote: (targetUserId: string) => void;
}

export function SwapHoldVoteBar({
  room,
  currentUserId,
  holdVotes,
  busy,
  onVote,
}: SwapHoldVoteBarProps) {
  const ev = evaluateHoldVotes(holdVotes, [room.buyerId, room.sellerId]);
  const myVote = holdVotes[currentUserId] ?? null;
  const canVote = !room.isMidman && (room.isBuyer || room.isSeller);

  return (
    <div className="space-y-2 border-t border-border bg-card/95 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <ArrowLeftRight className="h-3.5 w-3.5 text-cta" />
          Vote: Whose account will the midman hold? (Trader 1)
        </span>
        <Badge variant={ev.conflict ? "destructive" : "secondary"}>
          {ev.conflict ? "Mismatch (need 2/2)" : `${ev.votedCount}/2 voted`}
        </Badge>
      </div>
      {ev.conflict && (
        <p className="inline-flex items-center gap-1 text-destructive">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          Both parties must pick the same owner (2/2).
        </p>
      )}
      {canVote ? (
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: room.buyerId, label: `${room.buyerName}'s Account` },
            { id: room.sellerId, label: `${room.sellerName}'s Account` },
          ].map((opt) => (
            <Button
              key={opt.id}
              size="sm"
              disabled={busy}
              variant={myVote === opt.id ? "default" : "outline"}
              onClick={() => onVote(opt.id)}
              className="h-8 text-xs"
            >
              {opt.label}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">
          Waiting for both parties to vote on whose account will be held (2/2)...
        </p>
      )}
    </div>
  );
}
