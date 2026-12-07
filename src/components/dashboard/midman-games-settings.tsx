"use client";

import { Gamepad2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function MidmanGamesSettings({ initialGames: _initialGames }: { initialGames: string[] }) {
  void _initialGames;
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Gamepad2 className="h-4 w-4 text-cta" />Supported Game
        </CardTitle>
        <CardDescription>
          All verified midmen on mlbnsph handle Mobile Legends: Bang Bang transactions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 rounded-xl border bg-muted/20 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/games/mobile-legends.png" alt="Mobile Legends" className="h-9 w-9 rounded-lg border" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">Mobile Legends: Bang Bang</p>
            <p className="text-xs text-muted-foreground">Active for all Direct Buy, Swap, and Swap + Cash transactions.</p>
          </div>
          <Badge>Active</Badge>
        </div>
      </CardContent>
    </Card>
  );
}
