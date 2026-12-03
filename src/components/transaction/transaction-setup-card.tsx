"use client";

import { CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { TransactionRoomState } from "@/types/transaction";

interface TransactionSetupCardProps {
  room: TransactionRoomState;
  currentUserId: string;
  onMutated: () => void;
}

export function TransactionSetupCard({ room }: TransactionSetupCardProps) {
  if (room.setupStage !== "ACKNOWLEDGE_FLOW") return null;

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
