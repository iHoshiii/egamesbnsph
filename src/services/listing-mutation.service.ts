import "server-only";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createListingSchema,
  updateListingSchema,
  type CreateListingInput,
  type ListingMediaInput,
  type UpdateListingInput,
} from "@/lib/validations/listing";
import { getListingEditWindow } from "@/lib/utils/listing-edit";
import { pesosToCentavos } from "@/lib/utils/currency";
import { purgeListingMedia } from "./listing-media-cleanup.service";
import { invalidateListingsCache } from "@/lib/redis";
import type { ListingStatus } from "@/generated/prisma/enums";

function mapMediaRows(media: ListingMediaInput[]) {
  return media.map((m, idx) => ({
    mediaType: m.mediaType,
    storagePath: m.storagePath,
    publicUrl: m.publicUrl,
    mimeType: m.mimeType,
    fileSizeBytes: m.fileSizeBytes,
    sortOrder: idx,
  }));
}

async function findByIdempotencyKey(sellerId: string, idempotencyKey: string) {
  return prisma.listing.findUnique({
    where: { sellerId_idempotencyKey: { sellerId, idempotencyKey } },
    include: { media: true, category: true },
  });
}

export async function createListing(sellerId: string, rawInput: CreateListingInput) {
  const input = createListingSchema.parse(rawInput);

  if (input.idempotencyKey) {
    const existing = await findByIdempotencyKey(sellerId, input.idempotencyKey);
    if (existing) return existing;
  }

  try {
    const created = await prisma.listing.create({
      data: {
        sellerId,
        game: input.game,
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        priceCentavos: pesosToCentavos(input.pricePesos),
        status: "ACTIVE",
        skinsCount: input.skinsCount ?? null,
        collectorLevel: input.collectorLevel || null,
        highestRank: input.highestRank || null,
        midmanPreference: input.midmanPreference || null,
        idempotencyKey: input.idempotencyKey ?? null,
        media: { createMany: { data: mapMediaRows(input.media) } },
      },
      include: { media: true, category: true },
    });
    await invalidateListingsCache();
    return created;
  } catch (err) {
    const isUniqueConflict =
      typeof err === "object" && err !== null && "code" in err && (err as { code?: string }).code === "P2002";
    if (input.idempotencyKey && isUniqueConflict) {
      const existing = await findByIdempotencyKey(sellerId, input.idempotencyKey);
      if (existing) return existing;
    }
    throw err;
  }
}

export async function updateListing(listingId: string, sellerId: string, rawInput: UpdateListingInput) {
  const input = updateListingSchema.parse(rawInput);
  const existing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { sellerId: true, status: true, createdAt: true, media: { select: { storagePath: true } }, _count: { select: { transactions: true } } },
  });
  if (!existing || existing.sellerId !== sellerId) throw new Error("Unauthorized or listing not found.");
  if (existing._count.transactions > 0) throw new Error("Listings with an active or completed transaction cannot be edited.");
  if (!getListingEditWindow(existing.createdAt, existing.status).canEdit) throw new Error("The 30-minute edit window for this listing has expired.");

  const keptPaths = new Set(input.media.map((m) => m.storagePath));
  const orphanPaths = existing.media.map((m) => m.storagePath).filter((p) => !keptPaths.has(p));

  const updated = await prisma.$transaction(async (tx) => {
    await tx.listingMedia.deleteMany({ where: { listingId } });
    return tx.listing.update({
      where: { id: listingId },
      data: {
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        priceCentavos: pesosToCentavos(input.pricePesos),
        skinsCount: input.skinsCount ?? null,
        collectorLevel: input.collectorLevel || null,
        highestRank: input.highestRank || null,
        media: { createMany: { data: mapMediaRows(input.media) } },
      },
    });
  });

  // Remove deleted media files from Supabase Storage (best-effort)
  if (orphanPaths.length > 0) {
    const admin = createAdminClient();
    await admin.storage.from("public-listings").remove(orphanPaths).catch(() => {});
  }
  await invalidateListingsCache();
  return updated;
}

export async function updateListingStatus(listingId: string, sellerId: string, status: ListingStatus) {
  // Only verified transaction completion can officially mark a listing SOLD
  if (status !== "ACTIVE" && status !== "PAUSED" && status !== "REMOVED") {
    throw new Error("Listings can only be marked SOLD through a completed midman transaction.");
  }
  const existing = await prisma.listing.findUnique({ where: { id: listingId }, select: { sellerId: true, status: true } });
  if (!existing || existing.sellerId !== sellerId) throw new Error("Unauthorized or listing not found.");
  if (existing.status === "SOLD" || existing.status === "RESERVED") {
    throw new Error("Listings in an active or completed transaction cannot change status.");
  }
  const updated = await prisma.$transaction(async (tx) => {
    if (status === "PAUSED" || status === "REMOVED") {
      await tx.transactionProposal.updateMany({ where: { listingId, status: "PENDING" }, data: { status: "EXPIRED" } });
    }
    return tx.listing.update({ where: { id: listingId }, data: { status } });
  });
  if (status === "REMOVED") await purgeListingMedia(listingId);
  await invalidateListingsCache();
  return updated;
}
