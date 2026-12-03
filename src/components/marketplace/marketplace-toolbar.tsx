"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ListingSortOption } from "@/types/listing";

const SORT_OPTIONS: { value: ListingSortOption; label: string }[] = [
  { value: "latest", label: "Latest" },
  { value: "oldest", label: "Oldest" },
  { value: "price_asc", label: "Lowest Price" },
  { value: "price_desc", label: "Highest Price" },
];

interface MarketplaceToolbarProps {
  totalCount: number;
  currentSort: ListingSortOption;
}

export function MarketplaceToolbar({ totalCount, currentSort }: MarketplaceToolbarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleSortChange(next: ListingSortOption) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "latest") params.delete("sort");
    else params.set("sort", next);
    const qs = params.toString();
    router.push(qs ? `/marketplace?${qs}` : "/marketplace");
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {totalCount} {totalCount === 1 ? "listing" : "listings"}
        </span>
        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <select
            aria-label="Sort listings"
            value={currentSort}
            onChange={(e) => handleSortChange(e.target.value as ListingSortOption)}
            className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-cta/60"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      <Link href="/listings/new">
        <Button size="sm" className="h-9 gap-1.5 rounded-xl">
          <PlusCircle className="h-4 w-4" />
          Post Listing
        </Button>
      </Link>
    </div>
  );
}
