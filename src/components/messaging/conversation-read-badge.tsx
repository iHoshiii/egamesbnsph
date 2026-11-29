"use client";

import { Check, CheckCheck } from "lucide-react";
import { ChatAvatar } from "./chat-avatar";

export type ConversationReadStatus =
  | "none"
  | "unread_by_me"
  | "read_by_me"
  | "seen_by_other"
  | "sent_unread";

export interface ConversationListItem {
  id: string;
  otherId: string;
  otherName: string;
  otherAvatarUrl: string | null;
  listingTitle: string | null;
  listingPriceCentavos: number | null;
  lastMessageBody: string | null;
  readStatus: ConversationReadStatus;
}

export function ConversationReadBadge({ conv }: { conv: ConversationListItem }) {
  if (conv.readStatus === "unread_by_me") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-destructive">
        <span className="h-2 w-2 rounded-full bg-destructive" />
        Unread
      </span>
    );
  }
  if (conv.readStatus === "read_by_me") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <CheckCheck className="h-3.5 w-3.5" />
        Read
      </span>
    );
  }
  if (conv.readStatus === "seen_by_other") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-emerald-500">
        <CheckCheck className="h-3.5 w-3.5" />
        Seen
        <ChatAvatar
          id={conv.otherId}
          name={conv.otherName}
          avatarUrl={conv.otherAvatarUrl}
          size="xs"
          title={`Seen by ${conv.otherName}`}
        />
      </span>
    );
  }
  if (conv.readStatus === "sent_unread") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Check className="h-3.5 w-3.5" />
        Not read yet
      </span>
    );
  }
  return null;
}
