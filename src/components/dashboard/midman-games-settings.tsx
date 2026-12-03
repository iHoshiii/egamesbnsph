"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Gamepad2, Save } from "lucide-react";
import { GAME_LIST, type GameValue } from "@/lib/constants/games";
import { updateMidmanGamesAction } from "@/app/actions/midman";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function MidmanGamesSettings({ initialGames }: { initialGames: GameValue[] }) {
  const [selected, setSelected] = useState<GameValue[]>(
    initialGames.length > 0 ? initialGames : ["MOBILE_LEGENDS"],
  );
  const [saving, setSaving] = useState(false);

  function toggleGame(game: GameValue) {
    setSelected((prev) =>
      prev.includes(game) ? prev.filter((g) => g !== game) : [...prev, game],
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (selected.length === 0) {
      toast.error("Select at least one game.");
      return;
    }
    setSaving(true);
    const res = await updateMidmanGamesAction({ games: selected });
    setSaving(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Supported games saved.");
  }

  return (
    <Card>
      <form onSubmit={handleSave}>
        <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <Gamepad2 className="h-4 w-4 text-cta" />Midmanship Games
            </CardTitle>
            <CardDescription>
              Choose which games you accept midman transactions for.
            </CardDescription>
          </div>
          <Button type="submit" size="sm" disabled={saving || selected.length === 0} className="shrink-0 gap-1.5">
            <Save className="h-3.5 w-3.5" />{saving ? "Saving..." : "Save Games"}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {GAME_LIST.map((game) => {
              const active = selected.includes(game.value);
              return (
                <Button
                  key={game.value}
                  type="button"
                  size="sm"
                  disabled={!game.available}
                  variant={active ? "default" : "outline"}
                  onClick={() => game.available && toggleGame(game.value)}
                  className="h-10 w-full flex-col gap-0 text-xs disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>{game.label}</span>
                  {!game.available && (
                    <span className="text-[10px] font-normal text-muted-foreground">Coming soon</span>
                  )}
                </Button>
              );
            })}
          </div>
        </CardContent>
      </form>
    </Card>
  );
}
