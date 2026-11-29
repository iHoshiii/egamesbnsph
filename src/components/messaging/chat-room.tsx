"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Send, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ChatMessageItem, ChatParticipant } from "./chat-sync";
import { useChatMessages } from "./use-chat-messages";
import { useChatPresence } from "./use-chat-presence";
import { ChatMessageList } from "./chat-message-list";

export type { ChatMessageItem, ChatParticipant };

interface ChatRoomProps {
  conversationId: string;
  currentUserId: string;
  initialMessages: ChatMessageItem[];
  participants?: Record<string, ChatParticipant>;
}

export function ChatRoom({
  conversationId,
  currentUserId,
  initialMessages,
  participants = {},
}: ChatRoomProps) {
  const applyReadRef = useRef<(uid: string, ts: string) => void>(() => {});
  const presence = useChatPresence(conversationId, currentUserId, (uid, ts) => {
    applyReadRef.current(uid, ts);
  });
  const chat = useChatMessages(
    conversationId,
    currentUserId,
    initialMessages,
    participants,
    presence.clearTypingUser,
    presence.broadcastRead,
  );

  useEffect(() => {
    applyReadRef.current = chat.applyReadUpdate;
  }, [chat.applyReadUpdate]);

  const [body, setBody] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  // Scroll only the inner message pane so sending or typing never jumps the whole page
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.messages.length, presence.typingUsers.length]);

  function handleChange(value: string) {
    setBody(value);
    presence.notifyTyping(value.trim().length > 0);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;

    setBody("");
    presence.notifyTyping(false);
    const result = await chat.sendMessage(trimmed);
    if (result.error) {
      toast.error(result.error);
    }
  }

  return (
    <div className="flex h-[540px] flex-col rounded-xl border bg-card">
      <div className="flex items-center gap-2 border-b bg-cta/10 px-4 py-2 text-xs text-foreground">
        <ShieldAlert className="h-4 w-4 shrink-0 text-cta" />
        <span>
          Never send game passwords, OTPs, or recovery codes in chat. Agree on a verified midman before paying.
        </span>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto p-4">
        <ChatMessageList
          messages={chat.messages}
          currentUserId={currentUserId}
          participants={participants}
          readByUser={chat.readByUser}
          typingUsers={presence.typingUsers}
        />
      </div>

      <form onSubmit={handleSend} className="flex gap-2 border-t p-3">
        <Input
          value={body}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={() => presence.notifyTyping(false)}
          placeholder="Type a message..."
        />
        <Button type="submit" size="icon" disabled={!body.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
