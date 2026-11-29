"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Send, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ChatMessageItem, ChatParticipant } from "./chat-sync";
import type { ChatRoomCache } from "./chat-message-helpers";
import { useChatMessages } from "./use-chat-messages";
import { useChatPresence } from "./use-chat-presence";
import { ChatMessageList } from "./chat-message-list";

export type { ChatMessageItem, ChatParticipant };

interface ChatRoomProps {
  conversationId: string;
  currentUserId: string;
  initialMessages?: ChatMessageItem[];
  participants?: Record<string, ChatParticipant>;
  initialCache?: ChatRoomCache | null;
  className?: string;
}

export function ChatRoom({
  conversationId,
  currentUserId,
  initialMessages,
  participants = {},
  initialCache,
  className,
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
    initialCache,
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
  }, [chat.messages.length, presence.typingUsers.length, conversationId]);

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
    <div className={cn("flex h-[540px] flex-col rounded-xl border bg-card", className)}>
      <div className="flex items-center justify-between gap-2 border-b bg-cta/10 px-4 py-2 text-xs text-foreground">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 text-cta" />
          <span>
            Never send game passwords, OTPs, or recovery codes in chat. Agree on a verified midman before paying.
          </span>
        </div>
        {chat.isSyncing && (
          <span className="shrink-0 text-[11px] text-muted-foreground">Updating...</span>
        )}
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto p-4">
        {chat.isLoading ? (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            Loading messages...
          </div>
        ) : (
          <ChatMessageList
            messages={chat.messages}
            currentUserId={currentUserId}
            participants={chat.participants}
            readByUser={chat.readByUser}
            typingUsers={presence.typingUsers}
          />
        )}
      </div>

      <form onSubmit={handleSend} className="flex gap-2 border-t p-3">
        <Input
          value={body}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={() => presence.notifyTyping(false)}
          placeholder="Aa"
        />
        <Button type="submit" size="icon" disabled={!body.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
