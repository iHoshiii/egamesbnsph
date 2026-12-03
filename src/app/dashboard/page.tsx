import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusCircle } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getUserBookmarkedListings } from "@/services/bookmark.service";
import {
  getUserListings,
  getUserVerifiedBoughtCount,
  getUserVerifiedSoldCount,
} from "@/services/listing.service";
import { getMidmanProfileByUserId } from "@/services/midman.service";
import { getMidmanCompletedTransactions } from "@/services/midman-dashboard.service";
import { getOpenReportCount } from "@/services/admin-case.service";
import { getServerMfaStatus } from "@/services/mfa.service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DashboardSwitcher } from "@/components/dashboard/dashboard-switcher";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";
import { MfaSetupBanner } from "@/components/security/mfa-setup-banner";

async function DashboardContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/dashboard");

  const isAdmin = user.roles.some((r) => r.role === "ADMIN");
  const [listings, bookmarks, soldCount, boughtCount, midmanProfile, openReportCount, mfa] = await Promise.all([
    getUserListings(user.id),
    getUserBookmarkedListings(user.id),
    getUserVerifiedSoldCount(user.id),
    getUserVerifiedBoughtCount(user.id),
    getMidmanProfileByUserId(user.id),
    isAdmin ? getOpenReportCount() : Promise.resolve(0),
    getServerMfaStatus(),
  ]);
  const isPrivileged = isAdmin || Boolean(midmanProfile);
  if (isPrivileged && process.env.REQUIRE_ADMIN_MIDMAN_MFA === "true" && !mfa.hasVerifiedTotp) {
    redirect("/settings?tab=security#security-2fa");
  }

  const completedTransactions = midmanProfile
    ? await getMidmanCompletedTransactions(midmanProfile.id)
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            {midmanProfile ? "Midman Dashboard" : "Dashboard"}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">
              {user.profile?.displayName ?? user.email}
            </span>
            <Badge variant="outline" className="text-xs">
              {soldCount} sold
            </Badge>
            <Badge variant="outline" className="text-xs">
              {boughtCount} bought
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <DashboardSwitcher isMidman={Boolean(midmanProfile)} openReportCount={openReportCount} />
          )}
          <Link href="/listings/new">
            <Button className="gap-1.5">
              <PlusCircle className="h-4 w-4" />
              Post Listing
            </Button>
          </Link>
        </div>
      </div>

      {isPrivileged && !mfa.hasVerifiedTotp && (
        <MfaSetupBanner roleLabel={isAdmin ? "Admin" : "Midman"} />
      )}

      <DashboardTabs
        isMidman={Boolean(midmanProfile)}
        bookmarks={bookmarks}
        listings={listings.map((item) => ({
          id: item.id,
          game: item.game,
          title: item.title,
          priceCentavos: item.priceCentavos,
          status: item.status,
          createdAt: item.createdAt.toISOString(),
          skinsCount: item.skinsCount,
          highestRank: item.highestRank,
          category: { name: item.category.name },
        }))}
        completedTransactions={completedTransactions}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="h-72 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
