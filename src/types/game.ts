export type GameValue = "MOBILE_LEGENDS";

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
