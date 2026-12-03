"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { GAME_LIST, getGameConfig } from "@/lib/constants/games";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Category { id: string; slug: string; name: string }
interface BannerParams { game?: string; category?: string; collectorLevel?: string; maxPrice?: string; sort?: string }

const fieldClass =
  "h-8 w-full min-w-0 rounded-xl bg-muted/70 px-1.5 text-[10px] outline-none focus:ring-2 focus:ring-cta/60 disabled:cursor-not-allowed disabled:opacity-60 sm:h-9 sm:px-2.5 sm:text-xs";

const SHORT_GAME_LABELS: Record<string, string> = {
  MOBILE_LEGENDS: "ML",
  CLASH_OF_CLANS: "CoC",
  CODM: "CODM",
  PUBG_MOBILE: "PUBG",
  WILD_RIFT: "WR",
};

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
  const [selectedGame, setSelectedGame] = useState(sp.game ?? "all");
  const [selectedLevel, setSelectedLevel] = useState(sp.collectorLevel ?? "all");
  const levelCfg = getGameConfig(selectedGame !== "all" ? selectedGame : "MOBILE_LEGENDS");
  const hasFilters = Boolean(
    (sp.game && sp.game !== "all") ||
      (sp.category && sp.category !== "all") ||
      (sp.collectorLevel && sp.collectorLevel !== "all") ||
      sp.maxPrice,
  );

  return (
    <section className="space-y-2.5 rounded-2xl border bg-card p-2.5 shadow-xs sm:space-y-3 sm:p-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        {GAME_LIST.map((g) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={g.value}
            src={g.logoPath}
            alt={g.label}
            title={g.available ? g.label : `${g.label} (Unavailable)`}
            className={cn("h-8 w-8 shrink-0 rounded-xl border shadow-xs sm:h-10 sm:w-10", !g.available && "opacity-45 grayscale")}
          />
        ))}
      </div>

      <form method="GET" className="grid grid-cols-[1fr_1fr_1fr_0.9fr_auto] items-end gap-1 sm:gap-2">
        {sp.sort && sp.sort !== "latest" && <input type="hidden" name="sort" value={sp.sort} />}
        <div className="min-w-0 space-y-1">
          <label htmlFor="filter-game" className="block truncate text-[10px] font-medium text-muted-foreground sm:text-[11px]">Game</label>
          <select
            id="filter-game"
            name="game"
            value={selectedGame}
            onChange={(e) => { setSelectedGame(e.target.value); setSelectedLevel("all"); }}
            className={fieldClass}
          >
            <option value="all">All</option>
            {GAME_LIST.map((g) => {
              const short = SHORT_GAME_LABELS[g.value] ?? g.shortLabel;
              return (
                <option key={g.value} value={g.value} disabled={!g.available}>
                  {g.available ? short : `${short} (Soon)`}
                </option>
              );
            })}
          </select>
        </div>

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
            {selectedGame !== "all" ? levelCfg.tierLabel : "Level"}
          </label>
          <select
            id="filter-level"
            name="collectorLevel"
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className={fieldClass}
          >
            <option value="all">All</option>
            {levelCfg.tiers.map((tier) => (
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
