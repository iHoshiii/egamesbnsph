import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Bookmark } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getUserBookmarkedListings } from "@/services/bookmark.service";
import { DashboardBookmarksTab } from "@/components/dashboard/dashboard-bookmarks-tab";

async function BookmarksContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/bookmarks");

  const bookmarks = await getUserBookmarkedListings(user.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Bookmark className="h-6 w-6 text-cta" />
          Bookmarked
        </h1>
        <p className="text-sm text-muted-foreground">
          Saved listings you want to revisit ({bookmarks.length}).
        </p>
      </div>

      <DashboardBookmarksTab items={bookmarks} />
    </div>
  );
}

export default function BookmarksPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="h-72 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <BookmarksContent />
    </Suspense>
  );
}
