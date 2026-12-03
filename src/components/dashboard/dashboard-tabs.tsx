"use client";

import { useState } from "react";
import { CheckCircle2, LayoutList } from "lucide-react";
import type { MidmanCompletedTxItem } from "@/services/midman-dashboard.service";
import { DashboardListingsTab, type DashboardListingItem } from "./dashboard-listings-tab";
import { DashboardCompletedTab } from "./dashboard-completed-tab";

interface DashboardTabsProps {
  isMidman: boolean;
  listings: DashboardListingItem[];
  completedTransactions: MidmanCompletedTxItem[];
}

export function DashboardTabs({ isMidman, listings, completedTransactions }: DashboardTabsProps) {
  const [tab, setTab] = useState<"listings" | "completed">("listings");

  if (!isMidman) {
    return (
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">My Listings ({listings.length})</h2>
        <DashboardListingsTab listings={listings} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setTab("listings")}
          className={`inline-flex min-w-0 w-full items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm ${
            tab === "listings"
              ? "bg-cta text-cta-foreground font-semibold shadow-xs"
              : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <LayoutList className="h-4 w-4 shrink-0" />
          <span className="truncate">My Listings ({listings.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("completed")}
          className={`inline-flex min-w-0 w-full items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm ${
            tab === "completed"
              ? "bg-cta text-cta-foreground font-semibold shadow-xs"
              : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="truncate">Completed ({completedTransactions.length})</span>
        </button>
      </div>

      {tab === "listings" ? (
        <DashboardListingsTab listings={listings} />
      ) : (
        <DashboardCompletedTab items={completedTransactions} />
      )}
    </div>
  );
}
