"use client";

import { stripSystemPrefix } from "@/lib/utils/transaction-messages";
import { ChatMentionText } from "./chat-mention-text";

interface SystemChatNoticeProps {
  body: string;
  participantNames?: string[];
  currentUserName?: string | null;
  createdAt: string;
  sentLabel: string;
  showDivider: boolean;
  revealed: boolean;
  onToggle: () => void;
}

export function SystemChatNotice({
  body,
  participantNames = [],
  currentUserName,
  createdAt,
  sentLabel,
  showDivider,
  revealed,
  onToggle,
}: SystemChatNoticeProps) {
  const cleanBody = stripSystemPrefix(body);
  const isLong = cleanBody.includes("\n");

  return (
    <div className="py-1.5 text-center">
      {showDivider && sentLabel && (
        <div className="my-2">
          <time dateTime={createdAt} suppressHydrationWarning className="text-[11px] font-medium text-muted-foreground">
            {sentLabel}
          </time>
        </div>
      )}
      <button
        type="button"
        onClick={onToggle}
        title={sentLabel}
        className={`mx-auto block cursor-pointer rounded-xl border border-border/70 bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground transition-opacity hover:opacity-90 ${
          isLong ? "max-w-lg text-left" : "max-w-md text-center"
        }`}
      >
        <span className="mb-1 block text-center text-[10px] font-semibold uppercase tracking-wide text-foreground">
          System
        </span>
        <span className="whitespace-pre-wrap">
          <ChatMentionText text={cleanBody} participantNames={participantNames} currentUserName={currentUserName} boldAllCaps />
        </span>
      </button>
      {revealed && sentLabel && (
        <div className="mt-1 text-[10px] text-muted-foreground">
          <time dateTime={createdAt} suppressHydrationWarning>{sentLabel}</time>
        </div>
      )}
    </div>
  );
}
