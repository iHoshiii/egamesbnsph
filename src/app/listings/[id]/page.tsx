import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck, Sparkles, Trophy, User } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import { isListingBookmarked } from "@/services/bookmark.service";
import { getListingById } from "@/services/listing.service";
import { ListingActionsPanel } from "@/components/marketplace/listing-actions-panel";
import { ListingMediaGallery } from "@/components/marketplace/listing-media-gallery";
import { getGameConfig } from "@/lib/constants/games";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

async function ListingDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [listing, currentUser] = await Promise.all([
    getListingById(id),
    getCurrentSessionUser(),
  ]);

  if (!listing || listing.status === "REMOVED") {
    notFound();
  }

  const isOwner = currentUser?.id === listing.sellerId;
  const isBookmarked =
    currentUser && !isOwner ? await isListingBookmarked(currentUser.id, listing.id) : false;
  const gameCfg = getGameConfig(listing.game);
  const sellerName =
    listing.seller.profile?.displayName ?? listing.seller.profile?.username ?? "Seller";
  const sellerMidmanId =
    listing.seller.midmanProfile?.verificationStatus === "VERIFIED"
      ? listing.seller.midmanProfile.id
      : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        href={isOwner ? "/dashboard" : "/marketplace"}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        {isOwner ? "Back to Dashboard" : "Back to Marketplace"}
      </Link>

      <div className="grid gap-8 lg:grid-cols-3 lg:items-start">
        <ListingMediaGallery
          title={listing.title}
          description={listing.description}
          media={listing.media}
        />

        <div className="space-y-6 lg:sticky lg:top-20">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap gap-2">
                <Badge>{gameCfg.label}</Badge>
                <Badge variant="secondary">{listing.category.name}</Badge>
                <Badge variant={listing.status === "ACTIVE" ? "default" : "outline"}>
                  {listing.status}
                </Badge>
                {isOwner && <Badge variant="outline">Your Listing</Badge>}
              </div>
              <CardTitle className="pt-2 text-2xl">{listing.title}</CardTitle>
              <p className="text-2xl font-bold text-primary">
                {formatPhpFromCentavos(listing.priceCentavos)}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between border-b pb-2">
                  <dt className="flex items-center gap-1.5 text-muted-foreground">
                    <Sparkles className="h-4 w-4" />
                    {gameCfg.itemCountLabel}
                  </dt>
                  <dd className="font-medium">
                    {listing.skinsCount !== null ? listing.skinsCount : "-"}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b pb-2">
                  <dt className="text-muted-foreground">{gameCfg.tierLabel}</dt>
                  <dd className="font-medium">{listing.collectorLevel ?? "-"}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-1.5 text-muted-foreground">
                    <Trophy className="h-4 w-4" />
                    {gameCfg.rankLabel}
                  </dt>
                  <dd className="font-medium">{listing.highestRank ?? "-"}</dd>
                </div>
              </dl>

              <ListingActionsPanel
                listingId={listing.id}
                status={listing.status}
                createdAt={listing.createdAt}
                isOwner={isOwner}
                isSignedIn={Boolean(currentUser)}
                isBookmarked={isBookmarked}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <User className="h-4 w-4" />
                  Seller
                </CardTitle>
                <Badge variant="secondary" className="text-xs">
                  {listing.seller._count.sellerTransactions} sold
                </Badge>
              </div>
              <CardDescription className="flex flex-wrap items-center gap-1.5">
                <span>{sellerName}</span>
                {sellerMidmanId && (
                  <Link href={`/midmen/${sellerMidmanId}`}>
                    <Badge variant="secondary" className="gap-1 border border-emerald-500/30 bg-emerald-500/10 text-[11px] font-medium text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400">
                      <ShieldCheck className="h-3 w-3" />Midman
                    </Badge>
                  </Link>
                )}
              </CardDescription>
            </CardHeader>
            {listing.seller.profile?.bio && (
              <CardContent className="text-xs text-muted-foreground">
                {listing.seller.profile.bio}
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-8">
          <div className="h-96 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <ListingDetailContent params={params} />
    </Suspense>
  );
}
