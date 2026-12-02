"use client";

import { useState } from "react";
import { formatChatTimestamp, MESSAGE_TIME_GAP_MS } from "@/lib/utils/relative-time";
import { isAutomatedMessage } from "@/lib/utils/automated-message";
import { isSystemMessage } from "@/lib/utils/transaction-messages";
import type { ChatMessageItem, ChatParticipant } from "./chat-sync";
import { computeSeenByMessage } from "./chat-message-helpers";
import { ChatMessageRow } from "./chat-message-row";
import { ChatTypingIndicator } from "./chat-typing-indicator";
import { RemoveMessageDialog } from "./remove-message-dialog";
import { SystemChatNotice } from "./system-chat-notice";

interface ChatMessageListProps {
  conversationId: string;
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
  conversationId,
  messages,
  currentUserId,
  participants,
  readByUser,
  typingUsers,
}: ChatMessageListProps) {
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [removing, setRemoving] = useState<{ msg: ChatMessageItem; openedAtMs: number } | null>(null);
  const seenByMsg = computeSeenByMessage(messages, currentUserId, participants, readByUser);
  const lastMineIdx = messages.reduce((acc, m, i) => (m.senderId === currentUserId ? i : acc), -1);
  const typingList = typingUsers.map(
    (uid) => participants[uid] ?? { id: uid, name: "Someone", avatarUrl: null },
  );
  const participantNames = Object.values(participants).map((p) => p.name);
  const currentUserName = participants[currentUserId]?.name ?? null;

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
        const isSys = isSystemMessage(msg.body);
        const isMine = !isSys && msg.senderId === currentUserId;
        const prev = messages[idx - 1];
        const next = messages[idx + 1];
        const msgMs = Date.parse(msg.createdAt);
        const showDivider =
          idx === 0 || (Boolean(prev) && msgMs - Date.parse(prev.createdAt) > MESSAGE_TIME_GAP_MS);
        const nextHasGap = Boolean(next) && Date.parse(next.createdAt) - msgMs > MESSAGE_TIME_GAP_MS;
        const isFirstInGroup = !prev || prev.senderId !== msg.senderId || isSystemMessage(prev.body) || showDivider;
        const isLastInGroup = !next || next.senderId !== msg.senderId || isSystemMessage(next.body) || nextHasGap;
        const sender = participants[msg.senderId] ?? { id: msg.senderId, name: msg.senderName, avatarUrl: null };
        const seenHere = isSys ? [] : (seenByMsg[msg.id] ?? []);
        const readByOther = Object.entries(readByUser).some(
          ([uid, ts]) => uid !== currentUserId && Date.parse(ts) >= msgMs,
        );
        const statusText = isSys ? null : getStatusLabel(msg, idx === lastMineIdx, seenHere.length, readByOther);
        const sentLabel = formatChatTimestamp(msg.createdAt);

        if (isSys) {
          return (
            <SystemChatNotice
              key={msg.id} body={msg.body} participantNames={participantNames} currentUserName={currentUserName} createdAt={msg.createdAt} sentLabel={sentLabel}
              showDivider={showDivider} revealed={revealedIds.has(msg.id)}
              onToggle={() => toggleTimestamp(msg.id)}
            />
          );
        }

        return (
          <ChatMessageRow
            key={msg.id}
            msg={msg}
            sender={sender}
            participantNames={participantNames}
            currentUserName={currentUserName}
            isMine={isMine}
            isFirstInGroup={isFirstInGroup}
            isLastInGroup={isLastInGroup}
            showDivider={showDivider}
            addGroupGap={!showDivider && isFirstInGroup && idx > 0}
            sentLabel={sentLabel}
            revealed={revealedIds.has(msg.id)}
            statusText={statusText}
            seenHere={seenHere}
            onToggleTimestamp={() => toggleTimestamp(msg.id)}
            onRequestRemove={isAutomatedMessage(msg.body) ? undefined : () => setRemoving({ msg, openedAtMs: Date.now() })}
          />
        );
      })}
      <ChatTypingIndicator users={typingList} />
      <RemoveMessageDialog
        message={removing?.msg ?? null}
        openedAtMs={removing?.openedAtMs ?? 0}
        conversationId={conversationId}
        currentUserId={currentUserId}
        onClose={() => setRemoving(null)}
      />
    </div>
  );
}
