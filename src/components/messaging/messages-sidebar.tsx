"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { formatShortRelativeTime } from "@/lib/utils/relative-time";
import { Input } from "@/components/ui/input";
import { ChatAvatar } from "./chat-avatar";
import {
  ConversationReadBadge,
  type ConversationListItem,
} from "./conversation-read-badge";

interface MessagesSidebarProps {
  items: ConversationListItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onPrefetch: (id: string) => void;
}

export function MessagesSidebar({
  items,
  selectedId,
  onSelect,
  onPrefetch,
}: MessagesSidebarProps) {
  const [filter, setFilter] = useState<"ALL" | "UNREAD">(() =>
    items.some((c) => c.unreadCount > 0) ? "UNREAD" : "ALL",
  );
  const [search, setSearch] = useState("");

  const totalUnread = items.reduce((sum, c) => sum + c.unreadCount, 0);
  const query = search.trim().toLowerCase();
  const filtered = items.filter((c) => {
    if (filter === "UNREAD" && c.unreadCount === 0) return false;
    if (!query) return true;
    return (
      c.otherName.toLowerCase().includes(query) ||
      (c.listingTitle?.toLowerCase().includes(query) ?? false)
    );
  });

  return (
    <div className="flex h-full w-full min-w-0 flex-col overflow-hidden border-r border-border bg-card">
      <div className="space-y-3 border-b border-border p-3.5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight">Chats</h1>
          {totalUnread > 0 && (
            <span className="rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold text-white">
              {totalUnread} unread
            </span>
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chats..."
            className="h-9 rounded-full bg-muted/60 pl-8 text-xs"
          />
        </div>

        <div className="grid w-full grid-cols-2 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`inline-flex w-full cursor-pointer items-center justify-center rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === "ALL" ? "bg-cta text-cta-foreground font-semibold" : "bg-muted/40 text-muted-foreground hover:bg-muted"
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter("UNREAD")}
            className={`inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === "UNREAD" ? "bg-cta text-cta-foreground font-semibold" : "bg-muted/40 text-muted-foreground hover:bg-muted"
            }`}
          >
            Unread
            {totalUnread > 0 && (
              <span className="rounded-full bg-destructive px-1.5 text-[10px] font-bold text-white">
                {totalUnread >= 99 ? "99+" : totalUnread}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        {filtered.length === 0 ? (
          <p className="px-3 py-10 text-center text-xs text-muted-foreground">
            {filter === "UNREAD" ? "No unread messages." : "No matching chats."}
          </p>
        ) : (
          <div className="space-y-1">
            {filtered.map((conv) => {
              const isSelected = conv.id === selectedId;
              const isUnread = conv.unreadCount > 0;
              const sentByMe =
                conv.readStatus === "seen_by_other" || conv.readStatus === "sent_unread";
              const relTime = formatShortRelativeTime(conv.lastMessageAt);

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelect(conv.id)}
                  onMouseEnter={() => onPrefetch(conv.id)}
                  onFocus={() => onPrefetch(conv.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors ${
                    isSelected ? "bg-secondary ring-1 ring-cta/50" : "hover:bg-muted/60"
                  }`}
                >
                  <ChatAvatar id={conv.otherId} name={conv.otherName} avatarUrl={conv.otherAvatarUrl} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className={`truncate text-sm ${isUnread ? "font-bold text-foreground" : "font-medium"}`}>
                        {conv.otherName}
                      </span>
                      {conv.listingTitle && (
                        <span className="max-w-24 truncate rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          {conv.listingTitle}
                        </span>
                      )}
                    </div>
                    <p className={`truncate text-xs ${isUnread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                      {conv.lastMessageBody
                        ? sentByMe
                          ? `You: ${conv.lastMessageBody}`
                          : conv.lastMessageBody
                        : "No messages yet"}
                      <span suppressHydrationWarning>{relTime ? ` · ${relTime}` : ""}</span>
                    </p>
                  </div>
                  <div className="shrink-0">
                    <ConversationReadBadge conv={conv} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
