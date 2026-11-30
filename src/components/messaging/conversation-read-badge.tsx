"use client";

import { Check } from "lucide-react";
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
  listingId: string | null;
  listingTitle: string | null;
  listingPriceCentavos: number | null;
  lastMessageBody: string | null;
  lastMessageAt: string;
  unreadCount: number;
  readStatus: ConversationReadStatus;
}

export function ConversationReadBadge({ conv }: { conv: ConversationListItem }) {
  if (conv.unreadCount > 0) {
    return (
      <span
        className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-bold text-white"
        title={`${conv.unreadCount} unread message${conv.unreadCount === 1 ? "" : "s"}`}
      >
        {conv.unreadCount >= 99 ? "99+" : conv.unreadCount}
      </span>
    );
  }
  if (conv.readStatus === "seen_by_other") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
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
      <span
        className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
        title="Sent, not seen yet"
      >
        <Check className="h-3.5 w-3.5" />
      </span>
    );
  }
  return null;
}
