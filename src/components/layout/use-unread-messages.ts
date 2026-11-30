"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import {
  getActiveConversationId,
  type UnreadCounts,
} from "@/components/messaging/chat-sync";

const ZERO_COUNTS: UnreadCounts = { direct: 0, transaction: 0 };

// Share one Realtime subscription per user across desktop sidebar and mobile nav
const sharedRealtime = new Map<string, { refs: number; cleanup: () => void }>();

async function fetchUnreadCounts(): Promise<UnreadCounts> {
  const res = await fetch("/api/messages/unread", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch unread counts.");
  const data = (await res.json()) as Partial<UnreadCounts>;
  return {
    direct: typeof data.direct === "number" ? data.direct : 0,
    transaction: typeof data.transaction === "number" ? data.transaction : 0,
  };
}

function attachSharedUnreadRealtime(userId: string, queryClient: QueryClient) {
  const existing = sharedRealtime.get(userId);
  if (existing) {
    existing.refs += 1;
    return;
  }

  let active = true;
  let channel: RealtimeChannel | null = null;
  const supabase = createClient();

  void (async () => {
    const { data } = await supabase.auth.getSession();
    if (!active) return;
    if (data.session?.access_token) supabase.realtime.setAuth(data.session.access_token);

    channel = supabase
      .channel(`unread:${userId}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const row = payload.new as { sender_id?: string; conversation_id?: string };
          if (!row.sender_id || row.sender_id === userId) return;
          void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId) });
          if (row.conversation_id && row.conversation_id === getActiveConversationId()) return;
          void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "conversation_members" },
        () => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
        },
      )
      .subscribe();
  })();

  sharedRealtime.set(userId, {
    refs: 1,
    cleanup: () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    },
  });
}

function detachSharedUnreadRealtime(userId: string) {
  const entry = sharedRealtime.get(userId);
  if (!entry) return;
  entry.refs -= 1;
  if (entry.refs <= 0) {
    entry.cleanup();
    sharedRealtime.delete(userId);
  }
}

export function useUnreadMessages(
  userId: string | null,
  initialCounts: UnreadCounts,
): UnreadCounts {
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: userId ? queryKeys.unreadMessages(userId) : ["unread-messages", "guest"],
    queryFn: fetchUnreadCounts,
    enabled: Boolean(userId),
    initialData: initialCounts,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  useEffect(() => {
    if (!userId) return;
    attachSharedUnreadRealtime(userId, queryClient);
    return () => detachSharedUnreadRealtime(userId);
  }, [userId, queryClient]);

  return userId ? (data ?? initialCounts) : ZERO_COUNTS;
}
