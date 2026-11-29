export const GAME_VALUES = [
  "MOBILE_LEGENDS",
  "CLASH_OF_CLANS",
  "PUBG_MOBILE",
  "CODM",
  "WILD_RIFT",
] as const;

export type GameValue = (typeof GAME_VALUES)[number];

export interface GameConfig {
  value: GameValue;
  label: string;
  shortLabel: string;
  logoPath: string;
  available: boolean;
  titlePlaceholder: string;
  itemCountLabel: string;
  itemCountPlaceholder: string;
  tierLabel: string;
  tiers: readonly string[];
  rankLabel: string;
  ranks: readonly string[];
  detailsPlaceholder: string;
}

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
      "Seasoned / Senior Collector",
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
  CLASH_OF_CLANS: {
    value: "CLASH_OF_CLANS",
    label: "Clash of Clans (CoC)",
    shortLabel: "CoC",
    logoPath: "/games/clash-of-clans.png",
    available: false,
    titlePlaceholder: "e.g. Max TH16 with 40 Hero Skins",
    itemCountLabel: "Hero Skins / Sceneries",
    itemCountPlaceholder: "e.g. 25",
    tierLabel: "Town Hall Level",
    tiers: ["TH 10", "TH 11", "TH 12", "TH 13", "TH 14", "TH 15", "TH 16", "TH 17"],
    rankLabel: "Highest League",
    ranks: ["Gold", "Crystal", "Master", "Champion", "Titan", "Legend League"],
    detailsPlaceholder: "Include hero levels, builder hall level, Supercell ID bind status, or notes. Never post passwords or OTPs.",
  },
  PUBG_MOBILE: {
    value: "PUBG_MOBILE",
    label: "PUBG Mobile",
    shortLabel: "PUBG",
    logoPath: "/games/pubg-mobile.png",
    available: false,
    titlePlaceholder: "e.g. Glacier M416 Lv.7 + 80 Mythics",
    itemCountLabel: "Mythic / Outfits Count",
    itemCountPlaceholder: "e.g. 60",
    tierLabel: "Collection Tier",
    tiers: ["Starter", "Royale Pass", "Mythic Fashion", "Upgradable Gunlab", "X-Suit Collector"],
    rankLabel: "Highest Rank",
    ranks: ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Crown", "Ace", "Ace Master", "Ace Dominator", "Conqueror"],
    detailsPlaceholder: "Include upgradable gun skins, X-Suits, login bind status, or notes. Never post passwords or OTPs.",
  },
  CODM: {
    value: "CODM",
    label: "Call of Duty: Mobile (CODM)",
    shortLabel: "CODM",
    logoPath: "/games/codm.png",
    available: false,
    titlePlaceholder: "e.g. 5 Mythics + 18 Legendaries Garena PH",
    itemCountLabel: "Mythic / Legendary Count",
    itemCountPlaceholder: "e.g. 12",
    tierLabel: "Collection Tier",
    tiers: ["Starter", "Epic Collector", "Legendary Collector", "Mythic Collector"],
    rankLabel: "Highest Rank",
    ranks: ["Rookie", "Veteran", "Elite", "Pro", "Master", "Grand Master", "Legendary"],
    detailsPlaceholder: "Include Garena/Activision server, mythic gun levels, completionist camos, or notes. Never post passwords or OTPs.",
  },
  WILD_RIFT: {
    value: "WILD_RIFT",
    label: "Wild Rift",
    shortLabel: "Wild Rift",
    logoPath: "/games/wild-rift.png",
    available: false,
    titlePlaceholder: "e.g. Grandmaster Account 180 Skins",
    itemCountLabel: "Number of Skins",
    itemCountPlaceholder: "e.g. 120",
    tierLabel: "Collector Tier",
    tiers: ["Starter", "Collector", "Grand Collector", "Supreme Collector"],
    rankLabel: "Highest Rank",
    ranks: ["Iron", "Bronze", "Silver", "Gold", "Platinum", "Emerald", "Diamond", "Master", "Grandmaster", "Challenger", "Sovereign"],
    detailsPlaceholder: "Include champion pool, prestige/mythic chroma skins, Riot ID bind status, or notes. Never post passwords or OTPs.",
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
