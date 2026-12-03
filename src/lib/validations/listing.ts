import { z } from "zod";
import { GAME_CONFIGS, GAME_VALUES, isGameAvailable } from "@/lib/constants/games";

export const MAX_LISTING_IMAGES = 6;
export const MAX_LISTING_VIDEOS = 1;
export const MAX_IMAGE_BYTES = 500 * 1024;
export const MAX_VIDEO_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_DURATION_SECONDS = 30;
export const MAX_DESCRIPTION_CHARS = 1000;
export const MAX_TITLE_WORDS = 20;
export const MAX_PRICE_DIGITS = 7;
export const MAX_PRICE_PESOS = 9_999_999;
export const MAX_SKINS_DIGITS = 5;
export const MAX_SKINS_COUNT = 99_999;

export function countListingTitleWords(value: string): number {
  const trimmed = value.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm"] as const;

export const COLLECTOR_LEVELS = GAME_CONFIGS.MOBILE_LEGENDS.tiers;
export const HIGHEST_RANKS = GAME_CONFIGS.MOBILE_LEGENDS.ranks;

export const MIDMAN_PREFERENCES = [
  "Midman Required (Buyer/Seller Mutual)",
  "Midman Preferred",
  "Open to Verified Midmen Only",
] as const;

export const listingMediaInputSchema = z.object({
  mediaType: z.enum(["IMAGE", "VIDEO"]),
  storagePath: z
    .string()
    .min(1)
    .max(300)
    .refine((p) => !p.includes("..") && !p.startsWith("/"), "Invalid storage path."),
  publicUrl: z.string().url(),
  mimeType: z.string().min(1),
  fileSizeBytes: z.number().int().positive(),
  sortOrder: z.number().int().min(0).default(0),
});

export type ListingMediaInput = z.infer<typeof listingMediaInputSchema>;

function validateListingMedia(media: ListingMediaInput[], ctx: z.RefinementCtx) {
  const images = media.filter((m) => m.mediaType === "IMAGE");
  const videos = media.filter((m) => m.mediaType === "VIDEO");

  if (images.length < 1) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Please upload at least 1 photo.", path: ["media"] });
  }
  if (images.length > MAX_LISTING_IMAGES) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `You can upload at most ${MAX_LISTING_IMAGES} images.`, path: ["media"] });
  }
  if (videos.length > MAX_LISTING_VIDEOS) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `You can upload at most ${MAX_LISTING_VIDEOS} video.`, path: ["media"] });
  }
  for (const img of images) {
    if (!ALLOWED_IMAGE_TYPES.includes(img.mimeType as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Only JPEG, PNG, and WebP images are allowed.", path: ["media"] });
    }
    if (img.fileSizeBytes > MAX_IMAGE_BYTES) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Each image must be 0.5 MB (500 KB) or smaller.", path: ["media"] });
    }
  }
  for (const vid of videos) {
    if (!ALLOWED_VIDEO_TYPES.includes(vid.mimeType as (typeof ALLOWED_VIDEO_TYPES)[number])) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Only MP4 and WebM videos are allowed.", path: ["media"] });
    }
    if (vid.fileSizeBytes > MAX_VIDEO_BYTES) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Video must be 15 MB or smaller.", path: ["media"] });
    }
  }
}

const baseListingFields = {
  title: z
    .string()
    .trim()
    .min(4, "Title must be at least 4 characters.")
    .max(200, "Title must be 200 characters or fewer.")
    .refine(
      (v) => countListingTitleWords(v) <= MAX_TITLE_WORDS,
      `Title must be ${MAX_TITLE_WORDS} words or fewer.`,
    ),
  categoryId: z.string().uuid("Please select a valid category."),
  pricePesos: z
    .number({ message: "Please enter a valid price." })
    .min(50, "Minimum price is PHP 50.")
    .max(MAX_PRICE_PESOS, `Maximum price is PHP ${MAX_PRICE_PESOS.toLocaleString("en-PH")}.`),
  skinsCount: z
    .number()
    .int("Number of skins must be a whole number.")
    .min(0, "Number of skins cannot be negative.")
    .max(MAX_SKINS_COUNT, `Number of skins must be ${MAX_SKINS_DIGITS} digits or fewer.`)
    .nullable()
    .optional(),
  collectorLevel: z.string().max(60).nullable().optional(),
  highestRank: z.string().max(60).nullable().optional(),
  description: z
    .string()
    .max(MAX_DESCRIPTION_CHARS, `Description must be ${MAX_DESCRIPTION_CHARS} characters or fewer.`)
    .trim()
    .optional()
    .default(""),
  media: z.array(listingMediaInputSchema).optional().default([]),
};

export const createListingSchema = z
  .object({
    ...baseListingFields,
    game: z
      .enum(GAME_VALUES)
      .default("MOBILE_LEGENDS")
      .refine((g) => isGameAvailable(g), "This game is currently unavailable."),
    midmanPreference: z.string().max(80).nullable().optional(),
    idempotencyKey: z.string().uuid().optional(),
  })
  .superRefine((data, ctx) => validateListingMedia(data.media, ctx));

export const updateListingSchema = z
  .object(baseListingFields)
  .superRefine((data, ctx) => validateListingMedia(data.media, ctx));

export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
