"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { GAME_CONFIGS, GAME_VALUES } from "@/lib/constants/games";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { DateRangeFilter } from "@/types/profile";
export type { DateRangeFilter };
export const DASHBOARD_PAGE_SIZE = 20;

const DATE_OPTIONS: { id: DateRangeFilter; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "TODAY", label: "Today" },
  { id: "WEEK", label: "Last Week" },
  { id: "MONTH", label: "Last Month" },
];

export function matchesDateRange(isoDate: string | Date, range: DateRangeFilter): boolean {
  if (range === "ALL") return true;
  const ts = typeof isoDate === "string" ? Date.parse(isoDate) : isoDate.getTime();
  if (Number.isNaN(ts)) return true;
  const now = new Date();
  if (range === "TODAY") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return ts >= start;
  }
  const days = range === "WEEK" ? 7 : 30;
  return ts >= now.getTime() - days * 86_400_000;
}

interface DashboardFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  dateRange: DateRangeFilter;
  onDateRangeChange: (val: DateRangeFilter) => void;
  game: string;
  onGameChange: (val: string) => void;
  placeholder: string;
}

export function DashboardFilterBar({
  search, onSearchChange, dateRange, onDateRangeChange, game, onGameChange, placeholder,
}: DashboardFilterBarProps) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="relative flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="h-9 pl-8 text-xs"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="grid w-full grid-cols-4 items-center gap-0.5 rounded-lg border border-border bg-muted/30 p-0.5 sm:flex sm:w-auto sm:gap-1">
          {DATE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onDateRangeChange(opt.id)}
              className={`whitespace-nowrap rounded-md px-1 py-1.5 text-center text-[10px] font-medium transition-colors sm:px-2.5 sm:py-1 sm:text-xs ${
                dateRange === opt.id
                  ? "bg-cta text-cta-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by game"
          value={game}
          onChange={(e) => onGameChange(e.target.value)}
          className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground sm:w-auto"
        >
          <option value="ALL">All Games</option>
          {GAME_VALUES.map((val) => (
            <option key={val} value={val}>{GAME_CONFIGS[val].label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function DashboardPagination({
  page,
  totalItems,
  pageSize = DASHBOARD_PAGE_SIZE,
  onPageChange,
}: {
  page: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (next: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  return (
    <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
      <span>Page {page} of {totalPages} ({totalItems} items)</span>
      <div className="flex items-center gap-1.5">
        <Button type="button" variant="outline" size="sm" className="h-8 gap-1 px-2.5 text-xs" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="h-3.5 w-3.5" />Prev
        </Button>
        <Button type="button" variant="outline" size="sm" className="h-8 gap-1 px-2.5 text-xs" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next<ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
