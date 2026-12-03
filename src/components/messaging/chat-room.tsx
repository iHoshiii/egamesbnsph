"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ShieldAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMessageItem, ChatParticipant } from "./chat-sync";
import type { ChatRoomCache } from "./chat-message-helpers";
import { useChatMessages } from "./use-chat-messages";
import { useChatPresence } from "./use-chat-presence";
import { useChatPhotoDraft } from "./use-chat-photo-draft";
import { ChatMessageList } from "./chat-message-list";
import { ChatRoomFooter, type ChatFooterAction } from "./chat-room-footer";

export type { ChatMessageItem, ChatParticipant, ChatFooterAction };

interface ChatRoomProps {
  conversationId: string;
  currentUserId: string;
  initialMessages?: ChatMessageItem[];
  participants?: Record<string, ChatParticipant>;
  initialCache?: ChatRoomCache | null;
  lockedRedirect?: { href: string; label: string; note?: string } | null;
  footerAction?: ChatFooterAction | null;
  aboveFooter?: React.ReactNode;
  className?: string;
}

export function ChatRoom({
  conversationId,
  currentUserId,
  initialMessages,
  participants = {},
  initialCache,
  lockedRedirect = null,
  footerAction = null,
  aboveFooter = null,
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
  const photo = useChatPhotoDraft(currentUserId);
  const [showNotice, setShowNotice] = useState(true);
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
    if (!trimmed && !photo.pendingPhoto) return;

    let payload: string;
    try {
      payload = await photo.buildPayload(trimmed);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload photo.");
      return;
    }

    setBody("");
    presence.notifyTyping(false);
    const result = await chat.sendMessage(payload);
    if (result.error) toast.error(result.error);
  }

  return (
    <div className={cn("flex h-[540px] flex-col overflow-hidden rounded-xl border bg-card", className)}>
      {showNotice && (
        <div className="flex items-center justify-between gap-2 border-b bg-cta/10 px-4 py-2 text-xs text-foreground">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-cta" />
            <span>
              Never send game passwords, OTPs, or recovery codes in chat. Agree on a midman before paying.
            </span>
          </div>
          <button
            type="button"
            aria-label="Dismiss safety notice"
            onClick={() => setShowNotice(false)}
            className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div ref={listRef} className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-3 sm:p-4">
        {chat.isLoading ? (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            Loading messages...
          </div>
        ) : (
          <ChatMessageList
            conversationId={conversationId}
            messages={chat.messages}
            currentUserId={currentUserId}
            participants={chat.participants}
            readByUser={chat.readByUser}
            typingUsers={presence.typingUsers}
          />
        )}
      </div>

      {chat.isSyncing && (
        <div className="border-t bg-muted/20 px-4 py-1 text-center text-[11px] text-muted-foreground">
          Syncing...
        </div>
      )}

      {aboveFooter && (
        <div className="max-h-[42%] shrink-0 overflow-y-auto overscroll-contain">
          {aboveFooter}
        </div>
      )}

      <ChatRoomFooter
        body={body}
        mentionable={Object.values(chat.participants).filter((p) => p.id !== currentUserId)}
        photoPreviewUrl={photo.photoPreviewUrl}
        uploadingPhoto={photo.uploadingPhoto}
        onSelectPhoto={photo.setPendingPhoto}
        lockedRedirect={lockedRedirect}
        footerAction={footerAction}
        onChange={handleChange}
        onBlur={() => presence.notifyTyping(false)}
        onSubmit={handleSend}
      />
    </div>
  );
}
