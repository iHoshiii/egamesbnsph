import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusCircle } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  getUserListings,
  getUserVerifiedBoughtCount,
  getUserVerifiedSoldCount,
} from "@/services/listing.service";
import { getMidmanProfileByUserId } from "@/services/midman.service";
import { getMidmanCompletedTransactions } from "@/services/midman-dashboard.service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";

async function DashboardContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/dashboard");

  const [listings, soldCount, boughtCount, midmanProfile] = await Promise.all([
    getUserListings(user.id),
    getUserVerifiedSoldCount(user.id),
    getUserVerifiedBoughtCount(user.id),
    getMidmanProfileByUserId(user.id),
  ]);

  const completedTransactions = midmanProfile
    ? await getMidmanCompletedTransactions(midmanProfile.id)
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">
              {user.profile?.displayName ?? user.email}
            </span>
            <span>@{user.profile?.username}</span>
            {user.roles.map((r) => (
              <Badge key={r.id} variant="secondary" className="text-xs">
                {r.role}
              </Badge>
            ))}
            <Badge variant="outline" className="text-xs">
              {soldCount} sold
            </Badge>
            <Badge variant="outline" className="text-xs">
              {boughtCount} bought
            </Badge>
          </div>
        </div>
        <Link href="/listings/new">
          <Button className="gap-1.5">
            <PlusCircle className="h-4 w-4" />
            Post Listing
          </Button>
        </Link>
      </div>

      <DashboardTabs
        isMidman={Boolean(midmanProfile)}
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
