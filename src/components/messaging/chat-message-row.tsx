"use client";

import { Trash2 } from "lucide-react";
import { parseChatImageMessage } from "@/lib/utils/chat-image";
import type { ChatMessageItem, ChatParticipant } from "./chat-sync";
import { ChatAvatar } from "./chat-avatar";
import { ChatImageBubble } from "./chat-image-bubble";
import { ChatMentionText } from "./chat-mention-text";

interface ChatMessageRowProps {
  msg: ChatMessageItem;
  sender: ChatParticipant;
  participantNames: string[];
  currentUserName?: string | null;
  isMine: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  showDivider: boolean;
  addGroupGap: boolean;
  sentLabel: string;
  revealed: boolean;
  statusText: string | null;
  seenHere: ChatParticipant[];
  onToggleTimestamp: () => void;
  onRequestRemove?: () => void;
}

export function ChatMessageRow({
  msg, sender, participantNames, currentUserName, isMine, isFirstInGroup, isLastInGroup,
  showDivider, addGroupGap, sentLabel, revealed, statusText, seenHere, onToggleTimestamp, onRequestRemove,
}: ChatMessageRowProps) {
  const imgMsg = msg.unsent ? null : parseChatImageMessage(msg.body);
  const canRemove = Boolean(onRequestRemove && msg.status !== "sending" && !msg.id.startsWith("temp-"));
  const removeBtn = canRemove ? (
    <button
      type="button"
      onClick={onRequestRemove}
      aria-label="Remove message"
      title="Remove message"
      className="shrink-0 cursor-pointer rounded-full p-1 text-muted-foreground opacity-60 transition-opacity hover:bg-muted hover:text-destructive focus:opacity-100 md:opacity-0 md:group-hover/msg:opacity-100"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  ) : null;

  return (
    <div className={addGroupGap ? "pt-2.5" : ""}>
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

      <div className={`group/msg flex min-w-0 items-center gap-1.5 ${isMine ? "justify-end" : "justify-start"}`}>
        {!isMine &&
          (isLastInGroup ? (
            <ChatAvatar id={sender.id} name={sender.name} avatarUrl={sender.avatarUrl} />
          ) : (
            <span className="w-7 shrink-0" />
          ))}
        {isMine && removeBtn}
        {msg.unsent ? (
          <button
            type="button"
            onClick={onToggleTimestamp}
            className="max-w-[78%] cursor-pointer rounded-2xl border border-border/70 bg-muted/30 px-3.5 py-2 text-left text-xs italic text-muted-foreground"
          >
            Message unsent
          </button>
        ) : imgMsg ? (
          <ChatImageBubble
            imageUrl={imgMsg.imageUrl}
            caption={imgMsg.caption}
            participantNames={participantNames}
            currentUserName={currentUserName}
            isMine={isMine}
            sending={msg.status === "sending"}
          />
        ) : (
          <button
            type="button"
            onClick={onToggleTimestamp}
            title={sentLabel}
            className={`min-w-0 max-w-[85%] cursor-pointer whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-2xl px-3.5 py-2 text-left text-sm transition-opacity hover:opacity-90 sm:max-w-[78%] ${
              isMine ? "bg-cta text-cta-foreground font-medium" : "bg-muted text-foreground"
            } ${msg.status === "sending" ? "opacity-75" : ""}`}
          >
            <ChatMentionText text={msg.body} participantNames={participantNames} currentUserName={currentUserName} onYellowBubble={isMine} />
          </button>
        )}
        {!isMine && removeBtn}
      </div>

      {revealed && sentLabel && (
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
}
