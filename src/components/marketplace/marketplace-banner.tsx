"use client";

import { useState } from "react";
import Link from "next/link";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { GAME_LIST, getGameConfig } from "@/lib/constants/games";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Category { id: string; slug: string; name: string }
interface BannerParams { game?: string; category?: string; collectorLevel?: string; maxPrice?: string; sort?: string }

const fieldClass =
  "h-10 w-full rounded-xl bg-muted/70 px-3 text-sm outline-none focus:ring-2 focus:ring-cta/60 disabled:cursor-not-allowed disabled:opacity-60";

export function MarketplaceBanner({ categories, searchParams: sp }: { categories: Category[]; searchParams: BannerParams }) {
  const [selectedGame, setSelectedGame] = useState(sp.game ?? "all");
  const [selectedLevel, setSelectedLevel] = useState(sp.collectorLevel ?? "all");
  const gameCfg = selectedGame !== "all" ? getGameConfig(selectedGame) : null;
  const hasFilters = Boolean(
    (sp.game && sp.game !== "all") ||
      (sp.category && sp.category !== "all") ||
      (sp.collectorLevel && sp.collectorLevel !== "all") ||
      sp.maxPrice,
  );

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-xs">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">All In One Gaming Marketplace</h1>
            <p className="text-sm text-muted-foreground">Safe PH gaming trades backed by admin-verified midman.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {GAME_LIST.map((g) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={g.value}
                src={g.logoPath}
                alt={g.label}
                title={g.available ? g.label : `${g.label} (Unavailable)`}
                className={cn("h-11 w-11 rounded-xl border shadow-xs", !g.available && "opacity-45 grayscale")}
              />
            ))}
          </div>
        </div>

        <form method="GET" className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
          {sp.sort && sp.sort !== "latest" && <input type="hidden" name="sort" value={sp.sort} />}
          <div className="space-y-1">
            <label htmlFor="filter-game" className="text-xs font-medium text-muted-foreground">Game</label>
            <select
              id="filter-game"
              name="game"
              value={selectedGame}
              onChange={(e) => { setSelectedGame(e.target.value); setSelectedLevel("all"); }}
              className={fieldClass}
            >
              <option value="all">All Games</option>
              {GAME_LIST.map((g) => (
                <option key={g.value} value={g.value} disabled={!g.available}>
                  {g.available ? g.label : `${g.label} (Unavailable)`}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="filter-category" className="text-xs font-medium text-muted-foreground">Categories</label>
            <select id="filter-category" name="category" defaultValue={sp.category ?? "all"} className={fieldClass}>
              <option value="all">All Categories</option>
              {categories.map((cat) => {
                const locked = cat.slug !== "mlbb-accounts";
                return (
                  <option key={cat.id} value={cat.slug} disabled={locked}>
                    {locked ? `${cat.name} (Coming Soon)` : cat.name}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="filter-level" className="text-xs font-medium text-muted-foreground">
              {gameCfg ? gameCfg.tierLabel : "Collection Level"}
            </label>
            <select
              id="filter-level"
              name="collectorLevel"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              disabled={!gameCfg}
              className={fieldClass}
            >
              <option value="all">{gameCfg ? `All ${gameCfg.tierLabel}s` : "Select a game first"}</option>
              {gameCfg?.tiers.map((tier) => (<option key={tier} value={tier}>{tier}</option>))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="filter-max-price" className="text-xs font-medium text-muted-foreground">Max Budget (PHP)</label>
            <div className="flex gap-2">
              <input
                id="filter-max-price"
                name="maxPrice"
                type="number"
                min={0}
                defaultValue={sp.maxPrice ?? ""}
                placeholder="e.g. 5000"
                className={fieldClass}
              />
              <Button type="submit" className="h-10 shrink-0 gap-1.5 rounded-xl px-4">
                <SlidersHorizontal className="h-4 w-4" />
                Find
              </Button>
              {hasFilters && (
                <Link
                  href="/marketplace"
                  title="Reset filters"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <RotateCcw className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
