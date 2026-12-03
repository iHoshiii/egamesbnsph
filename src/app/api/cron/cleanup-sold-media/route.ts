import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";

const RETENTION_MS = 24 * 60 * 60 * 1000;

// Purges Storage media for undisputed SOLD listings older than 24h while keeping DB rows intact
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cutoff = new Date(Date.now() - RETENTION_MS);
  const candidates = await prisma.listing.findMany({
    where: {
      status: "SOLD",
      updatedAt: { lt: cutoff },
      media: { some: {} },
      transactions: {
        none: {
          dispute: { status: { in: ["OPEN", "UNDER_REVIEW"] } },
        },
      },
    },
    select: {
      id: true,
      media: { select: { id: true, storagePath: true } },
    },
    take: 50,
  });

  const paths = candidates.flatMap((l) => l.media.map((m) => m.storagePath));
  const mediaIds = candidates.flatMap((l) => l.media.map((m) => m.id));

  if (paths.length > 0) {
    const admin = createAdminClient();
    const { error } = await admin.storage.from("public-listings").remove(paths);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    await prisma.listingMedia.deleteMany({ where: { id: { in: mediaIds } } });
  }

  return NextResponse.json({
    cleanedListings: candidates.length,
    removedFiles: paths.length,
  });
}
