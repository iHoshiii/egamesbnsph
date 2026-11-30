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
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Gamepad2 className="h-4 w-4 text-cta" />Midmanship Games
        </CardTitle>
        <CardDescription>
          Choose which games you accept midman transactions for.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {GAME_LIST.map((game) => {
              const active = selected.includes(game.value);
              return (
                <Button
                  key={game.value}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  onClick={() => toggleGame(game.value)}
                  className="text-xs"
                >
                  {game.label}
                </Button>
              );
            })}
          </div>
          <Button type="submit" size="sm" disabled={saving || selected.length === 0} className="gap-1.5">
            <Save className="h-3.5 w-3.5" />{saving ? "Saving..." : "Save Games"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
