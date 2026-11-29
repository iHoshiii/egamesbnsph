"use client";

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

export function ChatMessageList({
  messages,
  currentUserId,
  participants,
  readByUser,
  typingUsers,
}: ChatMessageListProps) {
  const seenByMsg = computeSeenByMessage(messages, currentUserId, participants, readByUser);
  const lastMineIdx = messages.reduce(
    (acc, m, idx) => (m.senderId === currentUserId ? idx : acc),
    -1,
  );
  const typingList = typingUsers.map(
    (uid) => participants[uid] ?? { id: uid, name: "Someone", avatarUrl: null },
  );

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
        const isFirstInGroup = !prev || prev.senderId !== msg.senderId;
        const isLastInGroup = !next || next.senderId !== msg.senderId;
        const sender = participants[msg.senderId] ?? {
          id: msg.senderId,
          name: msg.senderName,
          avatarUrl: null,
        };
        const seenHere = seenByMsg[msg.id] ?? [];
        const isLastMine = idx === lastMineIdx;
        const msgMs = Date.parse(msg.createdAt);
        const readByOther = Object.entries(readByUser).some(
          ([uid, ts]) => uid !== currentUserId && Date.parse(ts) >= msgMs,
        );
        const statusText =
          msg.status === "sending"
            ? "Sending..."
            : msg.status === "failed"
              ? "Failed to send"
              : isLastMine && seenHere.length > 0
                ? "Seen"
                : isLastMine && !readByOther
                  ? "Delivered"
                  : null;

        return (
          <div key={msg.id} className={isFirstInGroup && idx > 0 ? "pt-2.5" : ""}>
            {!isMine && isFirstInGroup && (
              <span className="mb-1 ml-9 block text-[11px] text-muted-foreground">
                {sender.name}
              </span>
            )}
            <div className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}>
              {!isMine &&
                (isLastInGroup ? (
                  <ChatAvatar id={sender.id} name={sender.name} avatarUrl={sender.avatarUrl} />
                ) : (
                  <span className="w-7 shrink-0" />
                ))}
              <div
                className={`max-w-[78%] break-words rounded-2xl px-3.5 py-2 text-sm ${
                  isMine
                    ? "bg-cta text-cta-foreground font-medium"
                    : "bg-muted text-foreground"
                } ${msg.status === "sending" ? "opacity-75" : ""}`}
              >
                {msg.body}
              </div>
            </div>

            {(statusText || seenHere.length > 0) && (
              <div className="mt-1 flex items-center justify-end gap-1.5 pr-0.5 text-[11px] text-muted-foreground">
                {statusText && (
                  <span className={msg.status === "failed" ? "text-destructive" : ""}>
                    {statusText}
                  </span>
                )}
                {seenHere.length > 0 && (
                  <span className="inline-flex items-center -space-x-1">
                    {seenHere.map((p) => (
                      <ChatAvatar
                        key={p.id}
                        id={p.id}
                        name={p.name}
                        avatarUrl={p.avatarUrl}
                        size="xs"
                        title={`Seen by ${p.name}`}
                      />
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
