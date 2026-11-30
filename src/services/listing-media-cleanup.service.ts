import "server-only";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";

// Delete a listing's media rows and Supabase Storage files to free bucket space while keeping the listing record.
export async function purgeListingMedia(listingId: string): Promise<number> {
  const media = await prisma.listingMedia.findMany({
    where: { listingId },
    select: { storagePath: true },
  });
  if (media.length === 0) return 0;

  const paths = media.map((m) => m.storagePath).filter(Boolean);
  await prisma.listingMedia.deleteMany({ where: { listingId } });

  if (paths.length > 0) {
    const admin = createAdminClient();
    await admin.storage.from("public-listings").remove(paths).catch(() => {});
  }
  return paths.length;
}
