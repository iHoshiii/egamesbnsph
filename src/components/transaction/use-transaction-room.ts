"use client";

import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import { writeLocalTxCache } from "@/components/messaging/chat-local-cache";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";

export async function fetchTransactionRoom(transactionId: string): Promise<TransactionRoomState> {
  const res = await fetch(`/api/transactions/${transactionId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load transaction.");
  return (await res.json()) as TransactionRoomState;
}

export function useTransactionRoom(
  transactionId: string,
  currentUserId: string,
  initialData?: TransactionRoomState | null,
) {
  const queryClient = useQueryClient();

  const { data, isPending } = useQuery({
    queryKey: queryKeys.transaction(transactionId),
    queryFn: () => fetchTransactionRoom(transactionId),
    initialData: initialData ?? undefined,
    staleTime: 10_000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  const conversationIdRef = useRef<string | null>(data?.conversationId ?? initialData?.conversationId ?? null);

  useEffect(() => {
    if (data) {
      conversationIdRef.current = data.conversationId;
      writeLocalTxCache(currentUserId, transactionId, data);
    }
  }, [currentUserId, transactionId, data]);

  const refreshRoom = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.transaction(transactionId) });
    if (conversationIdRef.current) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat(conversationIdRef.current) });
    }
  }, [queryClient, transactionId]);

  useEffect(() => {
    let active = true;
    let channel: RealtimeChannel | null = null;
    const supabase = createClient();

    void (async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!active) return;
      if (sessionData.session?.access_token) supabase.realtime.setAuth(sessionData.session.access_token);

      channel = supabase
        .channel(`tx:${transactionId}:${crypto.randomUUID()}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "transactions", filter: `id=eq.${transactionId}` },
          refreshRoom,
        )
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "transaction_events", filter: `transaction_id=eq.${transactionId}` },
          refreshRoom,
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "payments", filter: `transaction_id=eq.${transactionId}` },
          refreshRoom,
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "transaction_surrenders", filter: `transaction_id=eq.${transactionId}` },
          refreshRoom,
        )
        .subscribe();
    })();

    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [transactionId, refreshRoom]);

  return { room: data ?? null, isLoading: isPending && !data, refreshRoom };
}
