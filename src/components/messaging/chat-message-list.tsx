"use client";

import { useState } from "react";
import { formatChatTimestamp, MESSAGE_TIME_GAP_MS } from "@/lib/utils/relative-time";
import type { ChatMessageItem, ChatParticipant } from "./chat-sync";
import { computeSeenByMessage } from "./chat-message-helpers";
import { ChatAvatar } from "./chat-avatar";
import { ChatTypingIndicator } from "./chat-typing-indicator";

interface ChatMessageListProps {
  messages: ChatMessageItem[];
  currentUserId: string;
  participants: Record<string, ChatParticipant>;
  readByUser: Record<string, string>;
  typingUsers: string[];
}

function getStatusLabel(
  msg: ChatMessageItem,
  isLastMine: boolean,
  seenCount: number,
  readByOther: boolean,
): string | null {
  if (msg.status === "sending") return "Sending...";
  if (msg.status === "failed") return "Failed to send";
  if (isLastMine && seenCount > 0) return "Seen";
  if (isLastMine && !readByOther) return "Delivered";
  return null;
}

export function ChatMessageList({
  messages,
  currentUserId,
  participants,
  readByUser,
  typingUsers,
}: ChatMessageListProps) {
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const seenByMsg = computeSeenByMessage(messages, currentUserId, participants, readByUser);
  const lastMineIdx = messages.reduce((acc, m, i) => (m.senderId === currentUserId ? i : acc), -1);
  const typingList = typingUsers.map(
    (uid) => participants[uid] ?? { id: uid, name: "Someone", avatarUrl: null },
  );

  function toggleTimestamp(id: string) {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (messages.length === 0 && typingList.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        No messages yet. Say hello and discuss the listing details.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {messages.map((msg, idx) => {
        const isMine = msg.senderId === currentUserId;
        const prev = messages[idx - 1];
        const next = messages[idx + 1];
        const msgMs = Date.parse(msg.createdAt);
        const showDivider =
          idx === 0 || (Boolean(prev) && msgMs - Date.parse(prev.createdAt) > MESSAGE_TIME_GAP_MS);
        const nextHasGap = Boolean(next) && Date.parse(next.createdAt) - msgMs > MESSAGE_TIME_GAP_MS;
        const isFirstInGroup = !prev || prev.senderId !== msg.senderId || showDivider;
        const isLastInGroup = !next || next.senderId !== msg.senderId || nextHasGap;
        const sender = participants[msg.senderId] ?? { id: msg.senderId, name: msg.senderName, avatarUrl: null };
        const seenHere = seenByMsg[msg.id] ?? [];
        const readByOther = Object.entries(readByUser).some(
          ([uid, ts]) => uid !== currentUserId && Date.parse(ts) >= msgMs,
        );
        const statusText = getStatusLabel(msg, idx === lastMineIdx, seenHere.length, readByOther);
        const sentLabel = formatChatTimestamp(msg.createdAt);

        return (
          <div key={msg.id} className={!showDivider && isFirstInGroup && idx > 0 ? "pt-2.5" : ""}>
            {showDivider && sentLabel && (
              <div className="my-3 text-center">
                <time dateTime={msg.createdAt} suppressHydrationWarning className="text-[11px] font-medium text-muted-foreground">
                  {sentLabel}
                </time>
              </div>
            )}

            {!isMine && isFirstInGroup && (
              <span className="mb-1 ml-9 block text-[11px] text-muted-foreground">{sender.name}</span>
            )}

            <div className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}>
              {!isMine &&
                (isLastInGroup ? (
                  <ChatAvatar id={sender.id} name={sender.name} avatarUrl={sender.avatarUrl} />
                ) : (
                  <span className="w-7 shrink-0" />
                ))}
              <button
                type="button"
                onClick={() => toggleTimestamp(msg.id)}
                title={sentLabel}
                className={`max-w-[78%] cursor-pointer whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-left text-sm transition-opacity hover:opacity-90 ${
                  isMine ? "bg-cta text-cta-foreground font-medium" : "bg-muted text-foreground"
                } ${msg.status === "sending" ? "opacity-75" : ""}`}
              >
                {msg.body}
              </button>
            </div>

            {revealedIds.has(msg.id) && sentLabel && (
              <div className={`mt-1 text-[10px] text-muted-foreground ${isMine ? "pr-1 text-right" : "pl-9 text-left"}`}>
                <time dateTime={msg.createdAt} suppressHydrationWarning>{sentLabel}</time>
              </div>
            )}

            {(statusText || seenHere.length > 0) && (
              <div className="mt-1 flex items-center justify-end gap-1.5 pr-0.5 text-[11px] text-muted-foreground">
                {statusText && (
                  <span className={msg.status === "failed" ? "text-destructive" : ""}>{statusText}</span>
                )}
                {seenHere.length > 0 && (
                  <span className="inline-flex items-center -space-x-1">
                    {seenHere.map((p) => (
                      <ChatAvatar key={p.id} id={p.id} name={p.name} avatarUrl={p.avatarUrl} size="xs" title={`Seen by ${p.name}`} />
                    ))}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
      <ChatTypingIndicator users={typingList} />
    </div>
  );
}
