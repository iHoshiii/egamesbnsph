import { describe, expect, it } from "vitest";
import {
  createListingSchema,
  MAX_IMAGE_BYTES,
  MAX_LISTING_IMAGES,
  MAX_VIDEO_BYTES,
} from "./listing";

const validImage = {
  mediaType: "IMAGE" as const,
  storagePath: "u/img-0.jpg",
  publicUrl: "https://example.com/img-0.jpg",
  mimeType: "image/jpeg",
  fileSizeBytes: 100_000,
  sortOrder: 0,
};

const baseInput = {
  title: "World Collector 400 Skins",
  game: "MOBILE_LEGENDS" as const,
  categoryId: "11111111-1111-4111-8111-111111111101",
  pricePesos: 3500,
  skinsCount: 400,
  collectorLevel: "World Collector",
  highestRank: "Mythical Immortal",
  description: "",
  media: [validImage],
};

describe("createListingSchema", () => {
  it("allows empty description when at least 1 photo is provided", () => {
    const res = createListingSchema.safeParse(baseInput);
    expect(res.success).toBe(true);
  });

  it("rejects listings with 0 photos", () => {
    const res = createListingSchema.safeParse({ ...baseInput, media: [] });
    expect(res.success).toBe(false);
  });

  it("rejects more than 6 images", () => {
    const media = Array.from({ length: MAX_LISTING_IMAGES + 1 }, (_, i) => ({
      ...validImage,
      storagePath: `u/img-${i}.jpg`,
      publicUrl: `https://example.com/img-${i}.jpg`,
      sortOrder: i,
    }));

    const res = createListingSchema.safeParse({ ...baseInput, media });
    expect(res.success).toBe(false);
  });

  it("rejects images larger than 0.5 MB", () => {
    const res = createListingSchema.safeParse({
      ...baseInput,
      media: [{ ...validImage, fileSizeBytes: MAX_IMAGE_BYTES + 1 }],
    });
    expect(res.success).toBe(false);
  });

  it("rejects video > 15 MB", () => {
    const res = createListingSchema.safeParse({
      ...baseInput,
      media: [
        validImage,
        {
          mediaType: "VIDEO",
          storagePath: "u/vid.mp4",
          publicUrl: "https://example.com/vid.mp4",
          mimeType: "video/mp4",
          fileSizeBytes: MAX_VIDEO_BYTES + 1,
          sortOrder: 1,
        },
      ],
    });
    expect(res.success).toBe(false);
  });

  it("enforces 20-word title max, 7-digit price max, and 5-digit skins max", () => {
    const twentyWords = Array.from({ length: 20 }, (_, i) => `w${i}`).join(" ");
    const twentyOneWords = `${twentyWords} extra`;
    expect(createListingSchema.safeParse({ ...baseInput, title: twentyWords }).success).toBe(true);
    expect(createListingSchema.safeParse({ ...baseInput, title: twentyOneWords }).success).toBe(false);

    expect(createListingSchema.safeParse({ ...baseInput, pricePesos: 9_999_999 }).success).toBe(true);
    expect(createListingSchema.safeParse({ ...baseInput, pricePesos: 10_000_000 }).success).toBe(false);

    expect(createListingSchema.safeParse({ ...baseInput, skinsCount: 99_999 }).success).toBe(true);
    expect(createListingSchema.safeParse({ ...baseInput, skinsCount: 100_000 }).success).toBe(false);
  });
});
