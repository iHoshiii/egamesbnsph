import { Suspense } from "react";
import { connection } from "next/server";
import { getActiveListingsPage, getListingCategories } from "@/services/listing.service";
import { pesosToCentavos } from "@/lib/utils/currency";
import type { ListingSortOption } from "@/types/listing";
import { ListingCard } from "@/components/marketplace/listing-card";
import { MarketplaceBanner } from "@/components/marketplace/marketplace-banner";
import { MarketplacePagination } from "@/components/marketplace/marketplace-pagination";
import { MarketplaceToolbar } from "@/components/marketplace/marketplace-toolbar";

const VALID_SORTS = new Set<ListingSortOption>(["latest", "oldest", "price_asc", "price_desc"]);

interface MarketplaceSearchParams {
  q?: string;
  game?: string;
  category?: string;
  collectorLevel?: string;
  rank?: string;
  minSkins?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
  page?: string;
}

async function MarketplaceContent({
  searchParams,
}: {
  searchParams: Promise<MarketplaceSearchParams>;
}) {
  await connection();
  const sp = await searchParams;
  const minSkins = sp.minSkins ? Number(sp.minSkins) : undefined;
  const minPricePesos = sp.minPrice ? Number(sp.minPrice) : undefined;
  const maxPricePesos = sp.maxPrice ? Number(sp.maxPrice) : undefined;
  const pageNum = sp.page ? Number(sp.page) : 1;
  const sort: ListingSortOption =
    sp.sort && VALID_SORTS.has(sp.sort as ListingSortOption)
      ? (sp.sort as ListingSortOption)
      : "latest";

  const [categories, listingPage] = await Promise.all([
    getListingCategories(),
    getActiveListingsPage({
      query: sp.q,
      game: sp.game,
      categorySlug: sp.category,
      collectorLevel: sp.collectorLevel,
      highestRank: sp.rank,
      minSkins: Number.isFinite(minSkins) ? minSkins : undefined,
      minPriceCentavos:
        minPricePesos && Number.isFinite(minPricePesos)
          ? pesosToCentavos(minPricePesos)
          : undefined,
      maxPriceCentavos:
        maxPricePesos && Number.isFinite(maxPricePesos)
          ? pesosToCentavos(maxPricePesos)
          : undefined,
      sort,
      page: Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1,
    }),
  ]);
  const listings = listingPage.items;

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:space-y-5 sm:px-6 sm:py-6">
      <MarketplaceBanner
        key={`${sp.game ?? ""}:${sp.category ?? ""}:${sp.collectorLevel ?? ""}:${sp.maxPrice ?? ""}`}
        categories={categories}
        searchParams={sp}
      />
      <MarketplaceToolbar totalCount={listingPage.totalCount} currentSort={sort} />

      {listings.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card py-16 text-center text-sm text-muted-foreground">
          No active listings found.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {listings.map((item) => (
            <ListingCard
              key={item.id}
              id={item.id}
              game={item.game}
              title={item.title}
              priceCentavos={item.priceCentavos}
              skinsCount={item.skinsCount}
              collectorLevel={item.collectorLevel}
              highestRank={item.highestRank}
              midmanPreference={item.midmanPreference}
              categoryName={item.category.name}
              sellerName={
                item.seller.profile?.displayName ??
                item.seller.profile?.username ??
                "Seller"
              }
              sellerIsMidman={item.seller.midmanProfile?.verificationStatus === "VERIFIED"}
              sellerSoldCount={item.seller._count.sellerTransactions}
              createdAt={item.createdAt}
              media={item.media.map((m) => ({
                id: m.id,
                mediaType: m.mediaType,
                publicUrl: m.publicUrl,
              }))}
            />
          ))}
        </div>
      )}
      <MarketplacePagination
        page={listingPage.page}
        totalPages={listingPage.totalPages}
        searchParams={sp as Record<string, string | undefined>}
      />
    </div>
  );
}

export default function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<MarketplaceSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">
          <div className="h-28 animate-pulse rounded-2xl bg-card" />
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-60 animate-pulse rounded-2xl bg-card" />
            ))}
          </div>
        </div>
      }
    >
      <MarketplaceContent searchParams={searchParams} />
    </Suspense>
  );
}
