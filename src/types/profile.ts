export interface SocialPlatformOption {
  platform: string;
  label: string;
  src: string;
  placeholder: string;
}

export interface UserSocialLink {
  platform: string;
  handle: string | null;
  url: string;
}

export type DateRangeFilter = "ALL" | "TODAY" | "WEEK" | "MONTH";

export interface DashboardListingItem {
  id: string;
  game: string;
  title: string;
  priceCentavos: number;
  status: string;
  createdAt: string;
  skinsCount: number | null;
  highestRank: string | null;
  category: { name: string };
}

export interface MidmanCompletedTxItem {
  id: string;
  listingTitle: string;
  game: string;
  buyerName: string;
  sellerName: string;
  agreedAmountCentavos: number;
  midmanFeeCentavos: number;
  completedAt: string;
}
