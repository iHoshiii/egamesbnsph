"use client";

import { User } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { getGameConfig, type GameValue } from "@/lib/constants/games";
import type { FeeTierInput } from "@/lib/utils/midman-fee";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface VerifiedMidmanOption {
  id: string;
  displayName: string;
  feeDescription: string;
  availabilityStatus: string;
  supportedGames: GameValue[];
  feeTiers: FeeTierInput[];
}

interface SelectedMidmanCardProps {
  midman: VerifiedMidmanOption;
  calculatedFee: number;
  locked: boolean;
  onViewProfile: () => void;
  onChangeMidman: () => void;
}

export function SelectedMidmanCard({
  midman,
  calculatedFee,
  locked,
  onViewProfile,
  onChangeMidman,
}: SelectedMidmanCardProps) {
  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs ${
        locked ? "border-border bg-muted/40 opacity-80" : "border-cta/60 bg-cta/5"
      }`}
    >
      <div className="min-w-0 space-y-1">
        <p className="truncate font-semibold text-foreground">{midman.displayName}</p>
        <div className="flex flex-wrap items-center gap-1">
          {(midman.supportedGames ?? []).map((g) => (
            <Badge key={g} variant="secondary" className="text-[10px]">
              {getGameConfig(g).label}
            </Badge>
          ))}
          <span className="font-semibold text-cta">{formatPhpFromCentavos(calculatedFee)} fee</span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button type="button" variant="ghost" size="sm" onClick={onViewProfile} className="h-8 gap-1 px-2 text-xs">
          <User className="h-3 w-3" />View Profile
        </Button>
        {!locked && (
          <Button type="button" variant="outline" size="sm" onClick={onChangeMidman}>
            Change
          </Button>
        )}
      </div>
    </div>
  );
}
