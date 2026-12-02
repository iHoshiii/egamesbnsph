"use client";

import { useState } from "react";
import { ArrowLeftRight, Search } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatTransactionTypeLabel } from "@/lib/utils/midman-fee";
import { formatShortRelativeTime } from "@/lib/utils/relative-time";
import { stripSystemPrefix } from "@/lib/utils/transaction-messages";
import { formatChatPreview } from "@/lib/utils/chat-image";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { TransactionListItem } from "@/services/transaction-list.service";

interface TransactionsSidebarProps {
  items: TransactionListItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onPrefetch: (item: TransactionListItem) => void;
}

export function TransactionsSidebar({
  items,
  selectedId,
  onSelect,
  onPrefetch,
}: TransactionsSidebarProps) {
  const [filter, setFilter] = useState<"UNREAD" | "PENDING" | "COMPLETED" | "DECLINED" | "ALL">("UNREAD");
  const [search, setSearch] = useState("");

  const totalUnread = items.reduce((sum, t) => sum + t.unreadCount, 0);
  const pendingCount = items.filter((t) => t.status !== "COMPLETED" && t.status !== "CANCELLED").length;
  const completedCount = items.filter((t) => t.status === "COMPLETED").length;
  const declinedCount = items.filter((t) => t.status === "CANCELLED").length;
  const query = search.trim().toLowerCase();
  const filtered = items.filter((t) => {
    if (filter === "COMPLETED" && t.status !== "COMPLETED") return false;
    if (filter === "DECLINED" && t.status !== "CANCELLED") return false;
    if (filter === "PENDING" && (t.status === "COMPLETED" || t.status === "CANCELLED")) return false;
    if (filter === "UNREAD" && t.unreadCount === 0) return false;
    if (!query) return true;
    return [t.roomTitle, t.listingTitle, t.midmanName, t.status].some((v) => v.toLowerCase().includes(query));
  });

  const emptyLabel =
    filter === "UNREAD" ? "No unread transaction messages."
      : filter === "PENDING" ? "No pending transactions."
        : filter === "COMPLETED" ? "No completed transactions yet."
          : filter === "DECLINED" ? "No declined transactions."
            : "No transactions yet.";

  return (
    <div className="flex h-full w-full min-w-0 flex-col overflow-hidden border-r border-border bg-card">
      <div className="space-y-3 border-b border-border p-3.5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight">Transactions</h1>
          {totalUnread > 0 && (
            <span className="rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold text-white">
              {totalUnread} unread
            </span>
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search transactions..." className="h-9 rounded-full bg-muted/60 pl-8 text-xs" />
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: "UNREAD", label: "Unread", badge: totalUnread > 0 ? (totalUnread >= 99 ? "99+" : String(totalUnread)) : null, alert: true },
              { id: "PENDING", label: "Pending", badge: pendingCount > 0 ? String(pendingCount) : null },
              { id: "COMPLETED", label: "Completed", badge: completedCount > 0 ? String(completedCount) : null },
              { id: "DECLINED", label: "Declined", badge: declinedCount > 0 ? String(declinedCount) : null },
              { id: "ALL", label: "All", badge: null },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-medium transition-colors ${
                filter === tab.id ? "bg-cta text-cta-foreground font-semibold" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {tab.label}
              {tab.badge && (
                <span className={`rounded-full px-1 text-[9px] font-bold ${"alert" in tab ? "bg-destructive text-white" : "bg-muted-foreground/20"}`}>
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <p className="px-3 py-10 text-center text-xs text-muted-foreground">{emptyLabel}</p>
        ) : (
          <div className="space-y-1">
            {filtered.map((tx) => {
              const isSelected = tx.id === selectedId;
              const isUnread = tx.unreadCount > 0;
              const relTime = formatShortRelativeTime(tx.lastMessageAt);

              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onSelect(tx.id)}
                  onMouseEnter={() => onPrefetch(tx)}
                  onFocus={() => onPrefetch(tx)}
                  className={`flex w-full min-w-0 items-start gap-2.5 overflow-hidden rounded-xl px-2.5 py-2.5 text-left transition-colors ${
                    isSelected ? "bg-secondary ring-1 ring-cta/50" : "hover:bg-muted/60"
                  }`}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cta/15 text-cta">
                    <ArrowLeftRight className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className={`truncate text-sm ${isUnread ? "font-bold text-foreground" : "font-medium"}`}>
                        {tx.roomTitle}
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-primary">
                        {tx.transactionType === "ACCOUNT_SWAP" ? "Swap" : formatPhpFromCentavos(tx.priceCentavos)}
                      </span>
                    </div>
                    <div className="flex min-w-0 flex-wrap items-center gap-1">
                      <Badge variant="outline" className="h-4 shrink-0 px-1 text-[9px]">{tx.role}</Badge>
                      <Badge variant="secondary" className="h-4 shrink-0 px-1 text-[9px]">{formatTransactionTypeLabel(tx.transactionType)}</Badge>
                      {tx.status === "CANCELLED" && (
                        <Badge variant="destructive" className="h-4 shrink-0 px-1 text-[9px]">Declined</Badge>
                      )}
                      <span className="truncate text-[11px] text-muted-foreground">{tx.listingTitle}</span>
                    </div>
                    <p className={`truncate text-xs ${isUnread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                      {tx.lastMessageBody ? formatChatPreview(stripSystemPrefix(tx.lastMessageBody)) : `Midman: ${tx.midmanName}`}
                      <span suppressHydrationWarning>{relTime ? ` · ${relTime}` : ""}</span>
                    </p>
                  </div>
                  {tx.unreadCount > 0 && (
                    <span className="mt-1 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-bold text-white">
                      {tx.unreadCount >= 99 ? "99+" : tx.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
