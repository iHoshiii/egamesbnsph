import type { QueryClient } from "@tanstack/react-query";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import { getActiveConversationId } from "@/components/messaging/chat-sync";
import {
  mergeIncomingMessage,
  type ChatRoomCache,
} from "@/components/messaging/chat-message-helpers";

// Share one Realtime subscription per user across desktop sidebar and mobile nav
const sharedRealtime = new Map<string, { refs: number; cleanup: () => void }>();

export function attachSharedUnreadRealtime(userId: string, queryClient: QueryClient) {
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
        if (row.conversation_id !== getActiveConversationId()) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversation_members" }, () => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "transaction_proposals" }, (payload) => {
        const row = payload.new as { conversation_id?: string; proposed_by_id?: string; status?: string };
        if (row.conversation_id) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.proposal(row.conversation_id) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.chat(row.conversation_id) });
        }
        if (row.status !== "PENDING" || row.proposed_by_id === userId) return;
        toast.info("New midman proposal received. Click Check to review roles and price.");
        void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "transaction_proposals" }, (payload) => {
        const row = payload.new as { conversation_id?: string; proposed_by_id?: string; status?: string };
        if (row.conversation_id) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.proposal(row.conversation_id) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.chat(row.conversation_id) });
        }
        if (row.proposed_by_id !== userId) return;
        if (row.status === "ACCEPTED") {
          toast.success("Midman proposal accepted! Your transaction room is ready.");
          void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(userId) });
        } else if (row.status === "REJECTED") {
          toast.info("Your midman proposal was declined.");
        }
      })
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

export function detachSharedUnreadRealtime(userId: string) {
  const entry = sharedRealtime.get(userId);
  if (!entry) return;
  entry.refs -= 1;
  if (entry.refs <= 0) {
    entry.cleanup();
    sharedRealtime.delete(userId);
  }
}
