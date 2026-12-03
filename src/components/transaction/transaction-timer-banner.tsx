"use client";

import { useEffect, useState } from "react";
import { isSurrenderBlockingProgress } from "@/lib/utils/surrender-flow";
import { getRoomTimerInfo } from "@/lib/utils/transaction-timers";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";
import { MidmanOverrideDialog } from "./midman-override-dialog";

interface TransactionTimerBannerProps {
  room: TransactionRoomState | null;
  currentUserId: string;
  onMutated: () => void;
}

export function TransactionTimerBanner({
  room,
  currentUserId,
  onMutated,
}: TransactionTimerBannerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  if (!room) return null;

  const info = getRoomTimerInfo(
    {
      status: room.status,
      transactionType: room.transactionType,
      buyerId: room.buyerId,
      sellerId: room.sellerId,
      buyerApproved: room.buyerApproved,
      sellerApproved: room.sellerApproved,
      fulfillmentNotes: room.fulfillmentNotes,
      surrenderBlocking: isSurrenderBlockingProgress(room.surrender.stage),
      updatedAt: room.updatedAt,
    },
    nowMs,
  );
  if (!info) return null;

  const showOverride = info.kind === "GHOST_OVERRIDE" && info.expired && room.isMidman;

  return (
    <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground sm:px-4">
      <p className="min-w-0 flex-1">{info.label}</p>
      {showOverride && (
        <MidmanOverrideDialog
          transactionId={room.id}
          currentUserId={currentUserId}
          onMutated={onMutated}
        />
      )}
    </div>
  );
}
