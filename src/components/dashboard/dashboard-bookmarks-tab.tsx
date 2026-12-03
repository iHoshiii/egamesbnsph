"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, X } from "lucide-react";
import { toast } from "sonner";
import { toggleBookmarkAction } from "@/app/actions/bookmark";
import { ListingCard, type ListingCardProps } from "@/components/marketplace/listing-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ListPagination, paginateList } from "@/components/ui/list-pagination";

const BOOKMARKS_PAGE_SIZE = 10;

export interface BookmarkedListingItem extends ListingCardProps {
  status: string;
}

export function DashboardBookmarksTab({ items }: { items: BookmarkedListingItem[] }) {
  const router = useRouter();
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const visible = items.filter((item) => !removedIds.includes(item.id));
  const paged = paginateList(visible, page, BOOKMARKS_PAGE_SIZE);

  async function handleRemove(listingId: string) {
    if (busyId) return;
    setBusyId(listingId);
    const res = await toggleBookmarkAction(listingId);
    setBusyId(null);
    if ("error" in res && typeof res.error === "string") {
      toast.error(res.error);
      return;
    }
    setRemovedIds((prev) => [...prev, listingId]);
    toast.success("Removed from Bookmarks.");
    router.refresh();
  }

  if (visible.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-3 py-12 text-center text-sm text-muted-foreground">
          <Bookmark className="mx-auto h-7 w-7 opacity-40" />
          <p>No bookmarked listings yet.</p>
          <Link href="/marketplace">
            <Button variant="outline" size="sm">Browse Marketplace</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {paged.items.map((item) => (
          <div key={item.id} className="relative">
            <ListingCard {...item} />
            <Button
              type="button"
              size="icon"
              variant="secondary"
              title="Remove Bookmark"
              aria-label="Remove Bookmark"
              disabled={busyId === item.id}
              onClick={() => handleRemove(item.id)}
              className="absolute right-3 top-3 z-10 h-7 w-7 rounded-full border border-border bg-background/90 shadow-xs hover:bg-destructive hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>
      <ListPagination page={paged.safePage} totalItems={visible.length} pageSize={BOOKMARKS_PAGE_SIZE} onPageChange={setPage} />
    </div>
  );
}
