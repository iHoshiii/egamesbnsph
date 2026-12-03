"use client";

import { useState } from "react";
import { DashboardListingRow } from "./listing-row";
import {
  DashboardFilterBar,
  DashboardPagination,
  matchesDateRange,
  type DateRangeFilter,
} from "./dashboard-filter-bar";

import type { DashboardListingItem } from "@/types/profile";
export type { DashboardListingItem };

const LISTINGS_PAGE_SIZE = 10;

export function DashboardListingsTab({ listings }: { listings: DashboardListingItem[] }) {
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<DateRangeFilter>("ALL");
  const [game, setGame] = useState("ALL");
  const [page, setPage] = useState(1);

  const q = search.trim().toLowerCase();
  const filtered = listings.filter((item) => {
    if (game !== "ALL" && item.game !== game) return false;
    if (!matchesDateRange(item.createdAt, dateRange)) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.name.toLowerCase().includes(q) ||
      item.status.toLowerCase().includes(q)
    );
  });

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / LISTINGS_PAGE_SIZE)));
  const paged = filtered.slice((safePage - 1) * LISTINGS_PAGE_SIZE, safePage * LISTINGS_PAGE_SIZE);

  return (
    <div className="space-y-4">
      <DashboardFilterBar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        dateRange={dateRange}
        onDateRangeChange={(v) => { setDateRange(v); setPage(1); }}
        game={game}
        onGameChange={(v) => { setGame(v); setPage(1); }}
        placeholder="Search listings..."
      />

      {paged.length === 0 ? (
        <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
          {listings.length === 0 ? "No listings yet." : "No matching listings."}
        </div>
      ) : (
        <div className="space-y-3">
          {paged.map((item) => (
            <DashboardListingRow key={item.id} listing={item} />
          ))}
        </div>
      )}

      <DashboardPagination page={safePage} totalItems={filtered.length} pageSize={LISTINGS_PAGE_SIZE} onPageChange={setPage} />
    </div>
  );
}
