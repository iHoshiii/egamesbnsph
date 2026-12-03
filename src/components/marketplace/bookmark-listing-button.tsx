"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { toggleBookmarkAction } from "@/app/actions/bookmark";
import { Button } from "@/components/ui/button";

interface BookmarkListingButtonProps {
  listingId: string;
  initialBookmarked: boolean;
  isSignedIn: boolean;
}

export function BookmarkListingButton({
  listingId,
  initialBookmarked,
  isSignedIn,
}: BookmarkListingButtonProps) {
  const router = useRouter();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [busy, setBusy] = useState(false);

  async function handleToggle() {
    if (!isSignedIn) {
      router.push(`/login?next=/listings/${listingId}`);
      return;
    }
    if (busy) return;
    setBusy(true);
    const nextOptimistic = !bookmarked;
    setBookmarked(nextOptimistic);
    const res = await toggleBookmarkAction(listingId);
    setBusy(false);
    if ("error" in res && typeof res.error === "string") {
      setBookmarked(!nextOptimistic);
      toast.error(res.error);
      return;
    }
    const saved = "bookmarked" in res ? Boolean(res.bookmarked) : nextOptimistic;
    setBookmarked(saved);
    toast.success(saved ? "Added to Bookmarks." : "Removed from Bookmarks.");
  }

  return (
    <Button
      type="button"
      className="w-full gap-2"
      variant={bookmarked ? "secondary" : "outline"}
      disabled={busy}
      onClick={handleToggle}
    >
      <Bookmark className={`h-4 w-4 ${bookmarked ? "fill-cta text-cta" : ""}`} />
      {bookmarked ? "Bookmarked" : "Add to Bookmark"}
    </Button>
  );
}
