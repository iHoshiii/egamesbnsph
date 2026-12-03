"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { ChatRoom } from "@/components/messaging/chat-room";
import { TransactionSidebar } from "./transaction-sidebar";
import { TransactionSetupCard } from "./transaction-setup-card";
import { TransactionAboveFooter } from "./transaction-above-footer";
import { TransactionTimerBanner } from "./transaction-timer-banner";
import { TransactionRoomHeader } from "./transaction-room-header";
import { DeclineAssignmentDialog } from "./decline-assignment-dialog";
import { useTransactionRoom } from "./use-transaction-room";
import { useTransactionFooter } from "./use-transaction-footer";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";
import type { TransactionListItem } from "@/services/transaction-list.service";

interface TransactionChatPaneProps {
  item: TransactionListItem;
  currentUserId: string;
  initialRoom?: TransactionRoomState | null;
  onMobileBack: () => void;
}

export function TransactionChatPane({
  item,
  currentUserId,
  initialRoom,
  onMobileBack,
}: TransactionChatPaneProps) {
  const { room, refreshRoom } = useTransactionRoom(item.id, currentUserId, initialRoom);
  const [showDetails, setShowDetails] = useState(false);
  const { lockedRedirect, footerAction, declineOpen, declineBusy, setDeclineOpen, confirmDecline } =
    useTransactionFooter(room, currentUserId, refreshRoom);
  const priceCentavos = room?.agreedAmountCentavos ?? room?.listingPriceCentavos ?? item.priceCentavos;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
      <TransactionRoomHeader
        item={item}
        room={room}
        currentUserId={currentUserId}
        priceCentavos={priceCentavos}
        showDetails={showDetails}
        onToggleDetails={() => setShowDetails((prev) => !prev)}
        onMobileBack={onMobileBack}
        onMutated={refreshRoom}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className={`${showDetails ? "hidden xl:flex" : "flex"} min-h-0 min-w-0 flex-1 flex-col`}>
          {room && (
            <TransactionSetupCard
              room={room}
              currentUserId={currentUserId}
              onMutated={refreshRoom}
            />
          )}
          <ChatRoom
            key={item.conversationId}
            conversationId={item.conversationId}
            currentUserId={currentUserId}
            participants={room?.participants}
            initialMessages={room?.initialMessages}
            lockedRedirect={lockedRedirect}
            footerAction={footerAction}
            aboveFooter={
              <>
                <TransactionTimerBanner room={room} currentUserId={currentUserId} onMutated={refreshRoom} />
                <TransactionAboveFooter room={room} currentUserId={currentUserId} onMutated={refreshRoom} />
              </>
            }
            className="h-full min-h-0 flex-1 overflow-hidden rounded-none border-0"
          />
        </div>

        {showDetails && (
          <div className="w-full shrink-0 space-y-4 overflow-y-auto border-l border-border bg-background p-4 xl:w-96">
            {room ? (
              <TransactionSidebar
                transactionId={room.id}
                currentUserId={currentUserId}
                status={room.status}
                isBuyer={room.isBuyer}
                isSeller={room.isSeller}
                isMidman={room.isMidman}
                fulfillmentNotes={room.fulfillmentNotes}
                agreedAmountCentavos={room.agreedAmountCentavos}
                midmanFeeCentavos={room.midmanFeeCentavos}
                feePayer={room.feePayer}
                sellerFeeMode={room.sellerFeeMode}
                paymentMethods={room.paymentMethods}
                payments={room.payments}
                reviews={room.reviews}
                dispute={room.dispute}
                surrenderSubmissions={room.surrender.submissions}
                onMutated={refreshRoom}
              />
            ) : (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-cta" />
                Loading deal details...
              </div>
            )}
          </div>
        )}
      </div>
      <DeclineAssignmentDialog
        open={declineOpen}
        busy={declineBusy}
        onOpenChange={setDeclineOpen}
        onConfirm={confirmDecline}
      />
    </div>
  );
}
