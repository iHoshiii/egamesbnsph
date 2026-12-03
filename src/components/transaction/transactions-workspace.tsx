"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight } from "lucide-react";
import { queryKeys } from "@/lib/query-keys";
import { fetchChatRoom } from "@/components/messaging/chat-message-helpers";
import { readLocalChatCache, readLocalTxCache } from "@/components/messaging/chat-local-cache";
import { useIsMobileViewport, useLockPageScroll } from "@/components/messaging/use-lock-page-scroll";
import { fetchTransactionRoom } from "./use-transaction-room";
import { TransactionsSidebar } from "./transactions-sidebar";
import { TransactionChatPane } from "./transaction-chat-pane";
import type { TransactionListItem } from "@/services/transaction-list.service";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";

async function fetchTransactions(): Promise<TransactionListItem[]> {
  const res = await fetch("/api/transactions", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load transactions.");
  const data = (await res.json()) as { items: TransactionListItem[] };
  return data.items;
}

interface TransactionsWorkspaceProps {
  userId: string;
  initialItems: TransactionListItem[];
  initialSelectedId?: string | null;
  initialActiveRoom?: TransactionRoomState | null;
  openRoomOnMobile?: boolean;
}

export function TransactionsWorkspace({
  userId,
  initialItems,
  initialSelectedId = null,
  initialActiveRoom = null,
  openRoomOnMobile = false,
}: TransactionsWorkspaceProps) {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId ?? initialItems[0]?.id ?? null,
  );
  const [mobileShowRoom, setMobileShowRoom] = useState(openRoomOnMobile);
  const isMobile = useIsMobileViewport();
  useLockPageScroll();

  const { data: items } = useQuery({
    queryKey: queryKeys.transactions(userId),
    queryFn: fetchTransactions,
    initialData: initialItems,
    staleTime: 10_000,
    refetchOnMount: "always",
  });

  // Sync fresh SSR items into React Query cache so newly created rooms open immediately without refresh
  useEffect(() => {
    if (initialSelectedId && !items.some((t) => t.id === initialSelectedId) && initialItems.some((t) => t.id === initialSelectedId)) {
      queryClient.setQueryData(queryKeys.transactions(userId), initialItems);
    }
  }, [initialItems, initialSelectedId, items, queryClient, userId]);

  const seedFromStorage = useCallback(
    (item: TransactionListItem) => {
      if (!queryClient.getQueryData(queryKeys.transaction(item.id))) {
        const savedTx = readLocalTxCache(userId, item.id);
        if (savedTx) queryClient.setQueryData(queryKeys.transaction(item.id), savedTx, { updatedAt: 0 });
      }
      if (!queryClient.getQueryData(queryKeys.chat(item.conversationId))) {
        const savedChat = readLocalChatCache(userId, item.conversationId);
        if (savedChat) queryClient.setQueryData(queryKeys.chat(item.conversationId), savedChat, { updatedAt: 0 });
      }
    },
    [queryClient, userId],
  );

  const prefetchTx = useCallback(
    (item: TransactionListItem) => {
      seedFromStorage(item);
      void queryClient.prefetchQuery({
        queryKey: queryKeys.transaction(item.id),
        queryFn: () => fetchTransactionRoom(item.id),
        staleTime: 60_000,
      });
      void queryClient.prefetchQuery({
        queryKey: queryKeys.chat(item.conversationId),
        queryFn: () => fetchChatRoom(item.conversationId),
        staleTime: 60_000,
      });
    },
    [queryClient, seedFromStorage],
  );

  useEffect(() => {
    for (const tx of items) seedFromStorage(tx);
    for (const tx of items.slice(0, 4)) {
      if (tx.id !== initialSelectedId) prefetchTx(tx);
    }
  }, [items, initialSelectedId, seedFromStorage, prefetchTx]);

  function handleSelect(id: string) {
    const match = items.find((t) => t.id === id);
    if (match) seedFromStorage(match);
    setSelectedId(id);
    setMobileShowRoom(true);
    window.history.replaceState(null, "", `/transactions/${id}`);
  }

  function handleMobileBack() {
    setMobileShowRoom(false);
    window.history.replaceState(null, "", "/transactions");
  }

  const activeTx = items.find((t) => t.id === selectedId) ?? initialItems.find((t) => t.id === selectedId) ?? null;
  const mountRoomPane = Boolean(activeTx && (!isMobile || mobileShowRoom));

  return (
    <div className="fixed inset-x-0 top-16 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-20 flex min-w-0 overflow-hidden overscroll-none border-t border-border bg-background md:static md:z-auto md:h-[calc(100dvh-4rem)] md:w-full">
      <div className={`${mobileShowRoom ? "hidden md:block" : "block"} h-full min-h-0 min-w-0 w-full shrink-0 overflow-hidden md:w-72 lg:w-80 xl:w-96`}>
        <TransactionsSidebar
          items={items}
          selectedId={selectedId}
          onSelect={handleSelect}
          onPrefetch={prefetchTx}
        />
      </div>

      <div className={`${mobileShowRoom ? "flex" : "hidden md:flex"} h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden`}>
        {mountRoomPane && activeTx ? (
          <TransactionChatPane
            item={activeTx}
            currentUserId={userId}
            initialRoom={activeTx.id === initialSelectedId ? initialActiveRoom : undefined}
            onMobileBack={handleMobileBack}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-sm text-muted-foreground">
            <ArrowLeftRight className="h-8 w-8 opacity-40" />
            <p>
              {items.length === 0 ? (
                <>
                  No transactions yet. Agree on a midman in{" "}
                  <Link href="/messages" className="font-medium text-primary hover:underline">
                    Messages
                  </Link>{" "}
                  to open a transaction room.
                </>
              ) : (
                "Select a transaction on the left to view the room."
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
