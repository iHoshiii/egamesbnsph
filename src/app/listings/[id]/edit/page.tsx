import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Clock } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getListingById, getListingCategories } from "@/services/listing.service";
import { getListingEditWindow } from "@/lib/utils/listing-edit";
import { ListingEditForm } from "@/components/marketplace/listing-edit-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function EditListingContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentSessionUser();
  if (!user) redirect(`/login?next=/listings/${id}/edit`);

  const [listing, categories] = await Promise.all([
    getListingById(id),
    getListingCategories(),
  ]);

  if (!listing || listing.status === "REMOVED") notFound();
  if (listing.sellerId !== user.id) redirect(`/listings/${id}`);

  const editWindow = getListingEditWindow(listing.createdAt, listing.status);
  if (!editWindow.canEdit) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5" />
              Edit Window Closed
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>Listings can only be edited within 30 minutes of posting while active or paused.</p>
            <Link href={`/listings/${id}`}>
              <Button variant="outline">Back to Listing</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <ListingEditForm
        userId={user.id}
        remainingMinutes={editWindow.remainingMinutes}
        categories={categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name }))}
        listing={{
          id: listing.id,
          game: listing.game,
          title: listing.title,
          categoryId: listing.categoryId,
          pricePesos: String(listing.priceCentavos / 100),
          skinsCount: listing.skinsCount !== null ? String(listing.skinsCount) : "",
          collectorLevel: listing.collectorLevel ?? "",
          highestRank: listing.highestRank ?? "",
          description: listing.description,
          media: listing.media.map((m) => ({
            mediaType: m.mediaType,
            storagePath: m.storagePath,
            publicUrl: m.publicUrl,
            mimeType: m.mimeType,
            fileSizeBytes: m.fileSizeBytes,
            sortOrder: m.sortOrder,
          })),
        }}
      />
    </div>
  );
}

export default function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-8">
          <div className="h-96 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <EditListingContent params={params} />
    </Suspense>
  );
}
