export type GameValue =
  | "MOBILE_LEGENDS"
  | "CLASH_OF_CLANS"
  | "PUBG_MOBILE"
  | "CODM"
  | "WILD_RIFT";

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
