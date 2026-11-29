"use client";

import { useState } from "react";
import { Search, ShieldCheck } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatShortRelativeTime } from "@/lib/utils/relative-time";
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
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");
  const [search, setSearch] = useState("");

  const totalUnread = items.reduce((sum, t) => sum + t.unreadCount, 0);
  const query = search.trim().toLowerCase();
  const filtered = items.filter((t) => {
    if (filter === "UNREAD" && t.unreadCount === 0) return false;
    if (!query) return true;
    return (
      t.listingTitle.toLowerCase().includes(query) ||
      t.midmanName.toLowerCase().includes(query) ||
      t.status.toLowerCase().includes(query)
    );
  });

  return (
    <div className="flex h-full flex-col border-r border-border bg-card">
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
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transactions..."
            className="h-9 rounded-full bg-muted/60 pl-8 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === "ALL" ? "bg-cta text-cta-foreground font-semibold" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter("UNREAD")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === "UNREAD" ? "bg-cta text-cta-foreground font-semibold" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            Unread
            {totalUnread > 0 && (
              <span className="rounded-full bg-destructive px-1.5 text-[10px] font-bold text-white">
                {totalUnread > 99 ? "99+" : totalUnread}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <p className="px-3 py-10 text-center text-xs text-muted-foreground">
            {filter === "UNREAD" ? "No unread transaction messages." : "No matching transactions."}
          </p>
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
                  className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors ${
                    isSelected ? "bg-secondary ring-1 ring-cta/50" : "hover:bg-muted/60"
                  }`}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className={`truncate text-sm ${isUnread ? "font-bold text-foreground" : "font-medium"}`}>
                        {tx.listingTitle}
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-primary">
                        {formatPhpFromCentavos(tx.priceCentavos)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="h-4 px-1 text-[9px]">{tx.role}</Badge>
                      <Badge variant="secondary" className="h-4 truncate px-1 text-[9px]">{tx.status}</Badge>
                    </div>
                    <p className={`truncate text-xs ${isUnread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                      {tx.lastMessageBody ?? `Midman: ${tx.midmanName}`}
                      {relTime ? ` · ${relTime}` : ""}
                    </p>
                  </div>
                  {tx.unreadCount > 0 && (
                    <span className="mt-1 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-bold text-white">
                      {tx.unreadCount > 99 ? "99+" : tx.unreadCount}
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
