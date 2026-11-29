import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { ChatMessageItem, ChatParticipant } from "./chat-sync";

interface RealtimeMessageRow {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

interface RealtimeMemberRow {
  user_id: string;
  last_read_at: string | null;
}

export function subscribeChatRoomDb(options: {
  conversationId: string;
  currentUserId: string;
  getParticipantName: (userId: string) => string;
  onMessage: (message: ChatMessageItem) => void;
  onMemberRead: (userId: string, lastReadAt: string) => void;
}): () => void {
  let active = true;
  let channel: RealtimeChannel | null = null;
  const supabase = createClient();

  void (async () => {
    const { data } = await supabase.auth.getSession();
    if (!active) return;
    if (data.session?.access_token) supabase.realtime.setAuth(data.session.access_token);

    channel = supabase
      .channel(`db:${options.conversationId}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${options.conversationId}`,
        },
        (payload) => {
          const row = payload.new as RealtimeMessageRow;
          if (!row?.id) return;
          options.onMessage({
            id: row.id,
            senderId: row.sender_id,
            senderName: options.getParticipantName(row.sender_id),
            body: row.body,
            createdAt: row.created_at,
            status: "delivered",
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "conversation_members",
          filter: `conversation_id=eq.${options.conversationId}`,
        },
        (payload) => {
          const row = payload.new as RealtimeMemberRow;
          if (row?.user_id && row.user_id !== options.currentUserId && row.last_read_at) {
            options.onMemberRead(row.user_id, row.last_read_at);
          }
        },
      )
      .subscribe();
  })();

  return () => {
    active = false;
    if (channel) void supabase.removeChannel(channel);
  };
}

export function getParticipantLabel(
  participants: Record<string, ChatParticipant>,
  userId: string,
): string {
  return participants[userId]?.name ?? "User";
}
