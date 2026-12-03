"use client";

import { useState } from "react";
import { Bookmark, CheckCircle2, LayoutList } from "lucide-react";
import type { MidmanCompletedTxItem } from "@/services/midman-dashboard.service";
import { DashboardBookmarksTab, type BookmarkedListingItem } from "./dashboard-bookmarks-tab";
import { DashboardListingsTab, type DashboardListingItem } from "./dashboard-listings-tab";
import { DashboardCompletedTab } from "./dashboard-completed-tab";

interface DashboardTabsProps {
  isMidman: boolean;
  listings: DashboardListingItem[];
  bookmarks: BookmarkedListingItem[];
  completedTransactions: MidmanCompletedTxItem[];
}

export function DashboardTabs({
  isMidman,
  listings,
  bookmarks,
  completedTransactions,
}: DashboardTabsProps) {
  const [tab, setTab] = useState<"listings" | "bookmarks" | "completed">("listings");

  const tabs = [
    { id: "listings" as const, label: `My Listings (${listings.length})`, icon: LayoutList, show: true },
    { id: "bookmarks" as const, label: `Bookmarks (${bookmarks.length})`, icon: Bookmark, show: true },
    { id: "completed" as const, label: `Completed (${completedTransactions.length})`, icon: CheckCircle2, show: isMidman },
  ].filter((t) => t.show);

  return (
    <div className="space-y-4">
      <div className={`grid gap-2 border-b border-border pb-3 ${isMidman ? "grid-cols-3" : "grid-cols-2"}`}>
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex min-w-0 w-full items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm ${
              tab === id
                ? "bg-cta font-semibold text-cta-foreground shadow-xs"
                : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {tab === "listings" && <DashboardListingsTab listings={listings} />}
      {tab === "bookmarks" && <DashboardBookmarksTab items={bookmarks} />}
      {tab === "completed" && <DashboardCompletedTab items={completedTransactions} />}
    </div>
  );
}
