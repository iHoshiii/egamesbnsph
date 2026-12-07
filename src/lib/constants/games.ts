import type { GameConfig, GameValue } from "@/types/game";
export type { GameConfig, GameValue };

export const GAME_VALUES = ["MOBILE_LEGENDS"] as const satisfies readonly GameValue[];

export const GAME_CONFIGS: Record<GameValue, GameConfig> = {
  MOBILE_LEGENDS: {
    value: "MOBILE_LEGENDS",
    label: "Mobile Legends",
    shortLabel: "MLBB",
    logoPath: "/games/mobile-legends.png",
    available: true,
    titlePlaceholder: "e.g. Exalted Collector 320 Skins",
    itemCountLabel: "Number of Skins",
    itemCountPlaceholder: "e.g. 250",
    tierLabel: "Collector Level",
    tiers: [
      "Amateur Collector",
      "Junior Collector",
      "Seasoned Collector",
      "Expert Collector",
      "Renowned Collector",
      "Exalted Collector",
      "Mega Collector",
      "World Collector",
      "Galaxy Collector",
    ],
    rankLabel: "Highest Rank",
    ranks: [
      "Warrior", "Elite", "Master", "Grandmaster", "Epic",
      "Legend", "Mythic", "Mythical Honor", "Mythical Glory", "Mythical Immortal",
    ],
    detailsPlaceholder: "Include emblem levels, recall/elimination effects, bind status, or notes. Never post passwords or OTPs.",
  },
};

export const GAME_LIST: GameConfig[] = GAME_VALUES.map((v) => GAME_CONFIGS[v]);

export function getGameConfig(game?: string | null): GameConfig {
  if (game && game in GAME_CONFIGS) {
    return GAME_CONFIGS[game as GameValue];
  }
  return GAME_CONFIGS.MOBILE_LEGENDS;
}

export function isGameAvailable(game?: string | null): game is GameValue {
  return Boolean(game && game in GAME_CONFIGS && GAME_CONFIGS[game as GameValue].available);
}
