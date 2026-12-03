import Link from "next/link";
import { LayoutDashboard, MessageSquare, Pencil } from "lucide-react";
import { startConversationAction } from "@/app/actions/messaging";
import { updateListingStatusAction } from "@/app/actions/listing";
import { getListingEditWindow } from "@/lib/utils/listing-edit";
import { BookmarkListingButton } from "@/components/marketplace/bookmark-listing-button";
import { ReportListingButton } from "@/components/marketplace/report-listing-button";
import { Button } from "@/components/ui/button";

interface ListingActionsPanelProps {
  listingId: string;
  status: string;
  createdAt: Date | string;
  isOwner: boolean;
  isSignedIn?: boolean;
  isBookmarked?: boolean;
}

export function ListingActionsPanel({
  listingId,
  status,
  createdAt,
  isOwner,
  isSignedIn = false,
  isBookmarked = false,
}: ListingActionsPanelProps) {
  if (isOwner) {
    const editWindow = getListingEditWindow(createdAt, status);

    return (
      <div className="space-y-2 pt-2">
        {editWindow.canEdit && (
          <Link href={`/listings/${listingId}/edit`} className="block">
            <Button className="w-full gap-2">
              <Pencil className="h-4 w-4" />
              Edit Listing ({editWindow.remainingMinutes} min left)
            </Button>
          </Link>
        )}
        <Link href="/dashboard" className="block">
          <Button variant={editWindow.canEdit ? "outline" : "default"} className="w-full gap-2">
            <LayoutDashboard className="h-4 w-4" />
            Manage in Dashboard
          </Button>
        </Link>
        {status !== "SOLD" && (
          <div className="grid grid-cols-2 gap-2">
            {status === "ACTIVE" && (
              <form action={updateListingStatusAction.bind(null, listingId, "PAUSED")}>
                <Button variant="outline" size="sm" className="w-full" type="submit">
                  Pause
                </Button>
              </form>
            )}
            {status === "PAUSED" && (
              <form action={updateListingStatusAction.bind(null, listingId, "ACTIVE")}>
                <Button variant="outline" size="sm" className="w-full" type="submit">
                  Activate
                </Button>
              </form>
            )}
            <form action={updateListingStatusAction.bind(null, listingId, "REMOVED")}>
              <Button variant="destructive" size="sm" className="w-full" type="submit">
                Remove
              </Button>
            </form>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2 pt-2">
      {status === "ACTIVE" && (
        <form action={startConversationAction.bind(null, listingId)}>
          <Button className="w-full gap-2" type="submit">
            <MessageSquare className="h-4 w-4" />
            Message Seller
          </Button>
        </form>
      )}
      <BookmarkListingButton
        listingId={listingId}
        initialBookmarked={isBookmarked}
        isSignedIn={isSignedIn}
      />
      <ReportListingButton listingId={listingId} />
    </div>
  );
}
