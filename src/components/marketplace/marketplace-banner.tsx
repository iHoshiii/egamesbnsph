"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { GAME_CONFIGS } from "@/lib/constants/games";
import { Button } from "@/components/ui/button";

interface Category { id: string; slug: string; name: string }
interface BannerParams { game?: string; category?: string; collectorLevel?: string; maxPrice?: string; sort?: string }

const fieldClass =
  "h-8 w-full min-w-0 rounded-xl bg-muted/70 px-1.5 text-[10px] outline-none focus:ring-2 focus:ring-cta/60 disabled:cursor-not-allowed disabled:opacity-60 sm:h-9 sm:px-2.5 sm:text-xs";

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  "mlbb-accounts": "Account",
  "pilot-boosting": "Pilot",
  "skins-items": "Items",
};

const subscribeMobile = (cb: () => void) => {
  const mq = window.matchMedia("(max-width: 639px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getIsMobile = () => window.matchMedia("(max-width: 639px)").matches;

export function MarketplaceBanner({ categories, searchParams: sp }: { categories: Category[]; searchParams: BannerParams }) {
  const isMobile = useSyncExternalStore(subscribeMobile, getIsMobile, () => false);
  const [selectedLevel, setSelectedLevel] = useState(sp.collectorLevel ?? "all");
  const mlCfg = GAME_CONFIGS.MOBILE_LEGENDS;
  const hasFilters = Boolean(
    (sp.category && sp.category !== "all") ||
      (sp.collectorLevel && sp.collectorLevel !== "all") ||
      sp.maxPrice,
  );

  return (
    <section className="space-y-2.5 rounded-2xl border bg-card p-2.5 shadow-xs sm:space-y-3 sm:p-4">
      <div className="flex items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mlCfg.logoPath}
          alt={mlCfg.label}
          className="h-8 w-8 shrink-0 rounded-xl border shadow-xs sm:h-9 sm:w-9"
        />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground sm:text-sm">Mobile Legends Marketplace</p>
          <p className="truncate text-[10px] text-muted-foreground sm:text-xs">
            Verified MLBB accounts with protected midman handover.
          </p>
        </div>
      </div>

      <form method="GET" className="grid grid-cols-[1fr_1fr_0.9fr_auto] items-end gap-1.5 sm:gap-2">
        {sp.sort && sp.sort !== "latest" && <input type="hidden" name="sort" value={sp.sort} />}
        <div className="min-w-0 space-y-1">
          <label htmlFor="filter-category" className="block truncate text-[10px] font-medium text-muted-foreground sm:text-[11px]">Category</label>
          <select id="filter-category" name="category" defaultValue={sp.category ?? "all"} className={fieldClass}>
            <option value="all">All</option>
            {categories.map((cat) => {
              const locked = cat.slug !== "mlbb-accounts";
              const short = SHORT_CATEGORY_LABELS[cat.slug] ?? cat.name;
              return (
                <option key={cat.id} value={cat.slug} disabled={locked}>
                  {locked ? `${short} (Soon)` : short}
                </option>
              );
            })}
          </select>
        </div>

        <div className="min-w-0 space-y-1">
          <label htmlFor="filter-level" className="block truncate text-[10px] font-medium text-muted-foreground sm:text-[11px]">
            {mlCfg.tierLabel}
          </label>
          <select
            id="filter-level"
            name="collectorLevel"
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className={fieldClass}
          >
            <option value="all">All</option>
            {mlCfg.tiers.map((tier) => (
              <option key={tier} value={tier}>
                {isMobile ? tier.replace(/\s+Collector$/i, "") : tier}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0 space-y-1">
          <label htmlFor="filter-max-price" className="block truncate text-[10px] font-medium text-muted-foreground sm:text-[11px]">Budget</label>
          <input
            id="filter-max-price"
            name="maxPrice"
            type="number"
            min={0}
            defaultValue={sp.maxPrice ?? ""}
            placeholder="Max ₱"
            className={fieldClass}
          />
        </div>

        <div className="flex shrink-0 gap-1">
          <Button type="submit" aria-label="Find listings" className="h-8 gap-1 rounded-xl px-2.5 text-xs sm:h-9 sm:px-4">
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Find</span>
          </Button>
          {hasFilters && (
            <Link
              href="/marketplace"
              title="Reset filters"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border bg-background text-muted-foreground hover:bg-muted hover:text-foreground sm:h-9 sm:w-9"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </form>
    </section>
  );
}
