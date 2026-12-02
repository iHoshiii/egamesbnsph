"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import { queryKeys } from "@/lib/query-keys";
import { fetchChatRoom, type ChatRoomCache } from "./chat-message-helpers";
import { readLocalChatCache } from "./chat-local-cache";
import { MessagesSidebar } from "./messages-sidebar";
import { DirectChatPane } from "./direct-chat-pane";
import type { ConversationListItem } from "./conversation-read-badge";
import type { VerifiedMidmanOption } from "./choose-midman-dialog";

async function fetchConversations(): Promise<ConversationListItem[]> {
  const res = await fetch("/api/messages", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load conversations.");
  const data = (await res.json()) as { items: ConversationListItem[] };
  return data.items;
}

interface MessagesWorkspaceProps {
  userId: string;
  initialItems: ConversationListItem[];
  midmen: VerifiedMidmanOption[];
  initialSelectedId?: string | null;
  initialActiveCache?: ChatRoomCache | null;
  openChatOnMobile?: boolean;
}

export function MessagesWorkspace({
  userId,
  initialItems,
  midmen,
  initialSelectedId = null,
  initialActiveCache = null,
  openChatOnMobile = false,
}: MessagesWorkspaceProps) {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId ?? initialItems[0]?.id ?? null,
  );
  const [mobileShowChat, setMobileShowChat] = useState(openChatOnMobile);

  const { data: items } = useQuery({
    queryKey: queryKeys.conversations(userId),
    queryFn: fetchConversations,
    initialData: initialItems,
    staleTime: 60_000,
  });

  // Hydrate old messages from localStorage (updatedAt: 0) so clicking any chat shows them in 0ms while syncing new ones
  const seedFromStorage = useCallback(
    (id: string) => {
      if (queryClient.getQueryData(queryKeys.chat(id))) return;
      const saved = readLocalChatCache(userId, id);
      if (saved) {
        queryClient.setQueryData(queryKeys.chat(id), saved, { updatedAt: 0 });
      }
    },
    [queryClient, userId],
  );

  const prefetchChat = useCallback(
    (id: string) => {
      seedFromStorage(id);
      void queryClient.prefetchQuery({
        queryKey: queryKeys.chat(id),
        queryFn: () => fetchChatRoom(id),
        staleTime: 60_000,
      });
    },
    [queryClient, seedFromStorage],
  );

  useEffect(() => {
    for (const conv of items) {
      seedFromStorage(conv.id);
    }
    for (const conv of items.slice(0, 4)) {
      if (conv.id !== initialSelectedId) prefetchChat(conv.id);
    }
  }, [items, initialSelectedId, seedFromStorage, prefetchChat]);

  function handleSelect(id: string) {
    seedFromStorage(id);
    setSelectedId(id);
    setMobileShowChat(true);
    window.history.replaceState(null, "", `/messages/${id}`);
  }

  function handleMobileBack() {
    setMobileShowChat(false);
    window.history.replaceState(null, "", "/messages");
  }

  const activeConv = items.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="flex h-[calc(100dvh-8rem-env(safe-area-inset-bottom,0px))] w-full min-w-0 overflow-hidden border-t border-border md:h-[calc(100dvh-4rem)]">
      <div className={`${mobileShowChat ? "hidden md:block" : "block"} min-w-0 w-full shrink-0 overflow-hidden md:w-72 lg:w-80 xl:w-96`}>
        <MessagesSidebar
          items={items}
          selectedId={selectedId}
          onSelect={handleSelect}
          onPrefetch={prefetchChat}
        />
      </div>

      <div className={`${mobileShowChat ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {activeConv ? (
          <DirectChatPane
            conversation={activeConv}
            currentUserId={userId}
            midmen={midmen}
            initialCache={activeConv.id === initialSelectedId ? initialActiveCache : undefined}
            onMobileBack={handleMobileBack}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-sm text-muted-foreground">
            <MessageSquare className="h-8 w-8 opacity-40" />
            <p>
              {items.length === 0 ? (
                <>
                  No conversations yet. Browse the{" "}
                  <Link href="/marketplace" className="font-medium text-primary hover:underline">
                    Marketplace
                  </Link>{" "}
                  to message a seller.
                </>
              ) : (
                "Select a chat on the left to start messaging."
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
