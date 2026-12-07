import type { QueryClient } from "@tanstack/react-query";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import { getActiveConversationId } from "@/components/messaging/chat-sync";
import { mergeIncomingMessage, type ChatRoomCache } from "@/components/messaging/chat-message-helpers";
import { notifyIncomingMessage, notifyTransactionEvent } from "./unread-realtime-notify";
import {
  notifyPaymentUploaded,
  notifyProposalInsert,
  notifyProposalUpdate,
  notifyTransactionCancelled,
  notifyTransactionInsert,
} from "./unread-realtime-deals";

// Share one Realtime subscription per user across desktop sidebar and mobile nav
const sharedRealtime = new Map<string, { refs: number; navigate: (url: string) => void; cleanup: () => void }>();

export function attachSharedUnreadRealtime(
  userId: string,
  queryClient: QueryClient,
  navigate: (url: string) => void,
) {
  const existing = sharedRealtime.get(userId);
  if (existing) {
    existing.refs += 1;
    existing.navigate = navigate;
    return;
  }

  let active = true;
  let channel: RealtimeChannel | null = null;
  const go = (url: string) => (sharedRealtime.get(userId)?.navigate ?? navigate)(url);
  const supabase = createClient();
  const ctx = { supabase, queryClient, userId, go };
  const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.access_token) supabase.realtime.setAuth(session.access_token);
  });

  void (async () => {
    const { data } = await supabase.auth.getSession();
    if (!active) return;
    if (data.session?.access_token) supabase.realtime.setAuth(data.session.access_token);

    channel = supabase
      .channel(`unread:${userId}:${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const row = payload.new as { id?: string; sender_id?: string; conversation_id?: string; body?: string; created_at?: string };
        if (!row.id || !row.sender_id || !row.conversation_id) return;
        const cached = queryClient.getQueryData<ChatRoomCache>(queryKeys.chat(row.conversation_id));
        if (cached) {
          const senderName = cached.participants?.[row.sender_id]?.name ?? "User";
          queryClient.setQueryData<ChatRoomCache>(queryKeys.chat(row.conversation_id), {
            ...cached,
            messages: mergeIncomingMessage(
              cached.messages,
              { id: row.id, senderId: row.sender_id, senderName, body: row.body ?? "", createdAt: row.created_at ?? new Date().toISOString(), status: "delivered" },
              userId,
            ),
          });
        }
        if (row.sender_id === userId) return;
        void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId) });
        const hidden = typeof document !== "undefined" && document.visibilityState !== "visible";
        if (hidden || row.conversation_id !== getActiveConversationId()) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
          void notifyIncomingMessage({ ...ctx, conversationId: row.conversation_id, senderId: row.sender_id, body: row.body ?? "" });
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversation_members" }, () => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId) });
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "transaction_proposals" }, (payload) => {
        const row = payload.new as { conversation_id?: string; proposed_by_id?: string; status?: string };
        if (row.conversation_id) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.proposal(row.conversation_id) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.chat(row.conversation_id) });
        }
        void notifyProposalInsert(ctx, row);
        if (row.status === "PENDING" && row.proposed_by_id !== userId) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "transaction_proposals" }, (payload) => {
        const row = payload.new as { conversation_id?: string; proposed_by_id?: string; buyer_id?: string; seller_id?: string; status?: string };
        if (row.conversation_id) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.proposal(row.conversation_id) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.chat(row.conversation_id) });
        }
        void notifyProposalUpdate(ctx, row);
        if (row.proposed_by_id === userId && row.status === "ACCEPTED") {
          void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
        }
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "transactions" }, (payload) => {
        const row = payload.new as { id?: string; buyer_id?: string; seller_id?: string };
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
        void notifyTransactionInsert(ctx, row);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "transactions" }, (payload) => {
        const row = payload.new as { id?: string; status?: string; buyer_id?: string; seller_id?: string; midman_profile_id?: string };
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
        void notifyTransactionCancelled(ctx, row);
        if (row.status === "CANCELLED" && (row.buyer_id === userId || row.seller_id === userId)) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
        }
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "payments" }, (payload) => {
        const row = payload.new as { payer_id?: string; transaction_id?: string };
        if (row.transaction_id) void queryClient.invalidateQueries({ queryKey: queryKeys.transaction(row.transaction_id) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
        void notifyPaymentUploaded(ctx, row);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "transaction_events" }, (payload) => {
        const row = payload.new as { transaction_id?: string; actor_id?: string | null; event_type?: string; summary?: string | null };
        void notifyTransactionEvent({ ...ctx, transactionId: row.transaction_id, actorId: row.actor_id, eventType: row.event_type, summary: row.summary });
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "transactions" }, () => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
      });
  })();

  sharedRealtime.set(userId, {
    refs: 1,
    navigate,
    cleanup: () => {
      active = false;
      authSub.subscription.unsubscribe();
      if (channel) void supabase.removeChannel(channel);
    },
  });
}

export function detachSharedUnreadRealtime(userId: string) {
  const entry = sharedRealtime.get(userId);
  if (!entry) return;
  entry.refs -= 1;
  if (entry.refs <= 0) {
    entry.cleanup();
    sharedRealtime.delete(userId);
  }
}
