"use client";

import { useState } from "react";
import { ArrowLeft, Clock, PanelRight, ShieldCheck } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChatRoom } from "@/components/messaging/chat-room";
import { TransactionSidebar } from "./transaction-sidebar";
import { TransactionSetupCard } from "./transaction-setup-card";
import { useTransactionRoom } from "./use-transaction-room";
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
  const [showDetails, setShowDetails] = useState(true);

  const status = room?.status ?? item.status;
  const priceCentavos = room?.agreedAmountCentavos ?? room?.listingPriceCentavos ?? item.priceCentavos;

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden" onClick={onMobileBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-sm font-semibold">{item.listingTitle}</p>
              <Badge className="text-[10px]">{status}</Badge>
              {room?.queuePosition !== null && room?.queuePosition !== undefined && (
                <Badge variant="secondary" className="text-[10px]">Queue #{room.queuePosition}</Badge>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {room
                ? `Buyer: ${room.buyerName} · Seller: ${room.sellerName} · Midman: ${room.midmanName}`
                : `Midman: ${item.midmanName}`}{" "}
              ({formatPhpFromCentavos(priceCentavos)})
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          variant={showDetails ? "secondary" : "outline"}
          onClick={() => setShowDetails((prev) => !prev)}
          className="gap-1.5 text-xs"
        >
          <PanelRight className="h-3.5 w-3.5" />
          {showDetails ? "Hide Details" : "Deal & Payment"}
        </Button>
      </div>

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
            className="min-h-0 flex-1 rounded-none border-0"
          />
        </div>

        {showDetails && (
          <div className="w-full shrink-0 space-y-4 overflow-y-auto border-l border-border bg-background p-4 xl:w-96">
            {room ? (
              <>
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
                  termsNotes={room.termsNotes}
                  buyerApproved={room.buyerApproved}
                  sellerApproved={room.sellerApproved}
                  paymentMethods={room.paymentMethods}
                  payments={room.payments}
                  review={room.review}
                  dispute={room.dispute}
                  onMutated={refreshRoom}
                />
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-1.5 text-sm">
                      <Clock className="h-3.5 w-3.5" />Activity History
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    {room.events.map((ev) => (
                      <div key={ev.id} className="flex justify-between gap-2 border-b pb-1.5 last:border-0">
                        <span>{ev.summary}</span>
                        <span className="shrink-0 text-muted-foreground">
                          {new Date(ev.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </>
            ) : (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
                <ShieldCheck className="h-4 w-4 animate-pulse text-emerald-500" />
                Loading deal details...
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
