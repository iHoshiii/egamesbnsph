"use client";

import Link from "next/link";
import { ArrowLeft, Clock, ShieldCheck } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChatRoom } from "@/components/messaging/chat-room";
import { TransactionSidebar } from "@/components/transaction/transaction-sidebar";
import { useTransactionRoom } from "@/components/transaction/use-transaction-room";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";

export function TransactionRoomClient({
  initialData,
  currentUserId,
}: {
  initialData: TransactionRoomState;
  currentUserId: string;
}) {
  const { room, refreshRoom } = useTransactionRoom(initialData);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link href="/transactions" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            All Transactions
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{room.listingTitle}</h1>
            <Badge>{room.status}</Badge>
            {room.queuePosition !== null && (
              <Badge variant="secondary">Queue #{room.queuePosition}</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Buyer: {room.buyerName} · Seller: {room.sellerName} · Midman: {room.midmanName} (
            {formatPhpFromCentavos(room.agreedAmountCentavos ?? room.listingPriceCentavos)})
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          3-Party Transaction Room
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <ChatRoom
            conversationId={room.conversationId}
            currentUserId={currentUserId}
            participants={room.participants}
            initialMessages={room.initialMessages}
          />
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="h-4 w-4" />
                Activity History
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
        </div>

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
          termsNotes={room.termsNotes}
          buyerApproved={room.buyerApproved}
          sellerApproved={room.sellerApproved}
          paymentMethods={room.paymentMethods}
          payments={room.payments}
          review={room.review}
          dispute={room.dispute}
          onMutated={refreshRoom}
        />
      </div>
    </div>
  );
}
