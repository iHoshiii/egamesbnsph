import type { ListingMediaInput } from "@/lib/validations/listing";

export type ListingSortOption = "latest" | "oldest" | "price_asc" | "price_desc";

export interface ListingFilters {
  query?: string;
  game?: string;
  categorySlug?: string;
  collectorLevel?: string;
  minSkins?: number;
  highestRank?: string;
  minPriceCentavos?: number;
  maxPriceCentavos?: number;
  sort?: ListingSortOption;
  page?: number;
  limit?: number;
}

export interface EditWindowStatus {
  canEdit: boolean;
  remainingMinutes: number;
}

export type EditableMedia =
  | { kind: "existing"; previewUrl: string; meta: ListingMediaInput }
  | { kind: "new"; previewUrl: string; file: File };

export interface PendingImage {
  file: File;
  previewUrl: string;
}

export interface PendingVideo {
  file: File;
  previewUrl: string;
}
