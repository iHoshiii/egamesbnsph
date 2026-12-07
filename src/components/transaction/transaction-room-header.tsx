"use client";

import { ArrowLeft, PanelRight } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { getTransactionPartyOptions } from "@/lib/utils/swap-flow";
import { Button } from "@/components/ui/button";
import { ReportUserDialog } from "./report-user-dialog";
import { StopTransactionDialog } from "./stop-transaction-dialog";
import { ReportMidmanDialog } from "@/components/midman/report-midman-dialog";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";
import type { TransactionListItem } from "@/services/transaction-list.service";

interface TransactionRoomHeaderProps {
  item: TransactionListItem;
  room: TransactionRoomState | null;
  currentUserId: string;
  priceCentavos: number;
  showDetails: boolean;
  onToggleDetails: () => void;
  onMobileBack: () => void;
  onMutated: () => void;
}

export function TransactionRoomHeader({
  item,
  room,
  currentUserId,
  priceCentavos,
  showDetails,
  onToggleDetails,
  onMobileBack,
  onMutated,
}: TransactionRoomHeaderProps) {
  const canStopDeal = Boolean(
    room?.isMidman && !["MIDMAN_ASSIGNED", "COMPLETED", "CANCELLED", "DISPUTED"].includes(room.status),
  );
  const requiresStopProof = Boolean(
    room && ["PAYMENT_VERIFIED", "FULFILLMENT_PENDING"].includes(room.status),
  );
  const parties = room ? getTransactionPartyOptions(room) : [];
  const subtitle = room
    ? `${parties.map((p) => (p.role ? `${p.role}: ${p.name}` : p.name)).join(" · ")} · Midman: ${room.midmanName}`
    : `Midman: ${item.midmanName}`;

  return (
    <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5 sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 md:hidden" onClick={onMobileBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold">{item.roomTitle}</p>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {subtitle} ({formatPhpFromCentavos(priceCentavos)})
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {canStopDeal && room && (
          <StopTransactionDialog
            transactionId={room.id}
            currentUserId={currentUserId}
            requiresProof={requiresStopProof}
            parties={parties}
            onMutated={onMutated}
          />
        )}
        {room?.isMidman && (
          <ReportUserDialog transactionId={room.id} parties={parties} />
        )}
        {room && (room.isBuyer || room.isSeller) && (
          <ReportMidmanDialog
            currentUserId={currentUserId}
            midmanUserId={room.midmanUserId}
            midmanName={room.midmanName}
            transactionId={room.id}
            compact
          />
        )}
        <Button
          type="button"
          size="sm"
          variant={showDetails ? "secondary" : "outline"}
          onClick={onToggleDetails}
          className="shrink-0 gap-1.5 px-2.5 text-xs sm:px-3"
        >
          <PanelRight className="h-3.5 w-3.5" />
          {showDetails ? "Hide Informations" : "Informations"}
        </Button>
      </div>
    </div>
  );
}
