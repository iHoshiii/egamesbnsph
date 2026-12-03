"use client";

import { GAME_LIST, type GameValue } from "@/lib/constants/games";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function GamePicker({ onSelect }: { onSelect: (game: GameValue) => void }) {
  return (
    <Card className="p-2">
      <CardHeader className="pb-4">
        <CardTitle className="text-2xl">Step 1: Choose a Game</CardTitle>
        <CardDescription className="text-base">
          Select the game you want to sell before filling out listing details.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GAME_LIST.map((g) => (
          <button
            key={g.value}
            type="button"
            disabled={!g.available}
            onClick={() => g.available && onSelect(g.value)}
            className={cn(
              "group relative flex flex-col items-center justify-center gap-4 rounded-xl border bg-card p-8 text-center transition-all",
              g.available
                ? "hover:border-primary hover:bg-accent/50 hover:shadow-md"
                : "cursor-not-allowed opacity-55",
            )}
          >
            {!g.available && (
              <Badge variant="secondary" className="absolute right-3 top-3 text-xs">
                Unavailable
              </Badge>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={g.logoPath}
              alt={g.label}
              className={cn(
                "h-20 w-20 rounded-2xl shadow-sm transition-transform",
                g.available ? "group-hover:scale-105" : "grayscale",
              )}
            />
            <span className="text-lg font-semibold tracking-tight">{g.label}</span>
          </button>
        ))}
      </CardContent>
    </Card>
  );
}
