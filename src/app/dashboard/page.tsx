import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusCircle } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getUserListings, getUserVerifiedSoldCount } from "@/services/listing.service";
import { getMidmanProfileByUserId } from "@/services/midman.service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DashboardListingRow } from "@/components/dashboard/listing-row";
import { MidmanPricingSettings } from "@/components/dashboard/midman-pricing-settings";
import { MidmanPaymentMethodsSettings } from "@/components/dashboard/midman-payment-methods-settings";
import { MidmanGamesSettings } from "@/components/dashboard/midman-games-settings";

async function DashboardContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/dashboard");
  const [listings, soldCount, midmanProfile] = await Promise.all([
    getUserListings(user.id),
    getUserVerifiedSoldCount(user.id),
    getMidmanProfileByUserId(user.id),
  ]);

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
              {soldCount} verified sold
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

      {midmanProfile && (
        <div className="space-y-6">
          <MidmanGamesSettings initialGames={midmanProfile.supportedGames ?? []} />
          <div className="grid gap-6 lg:grid-cols-2">
            <MidmanPricingSettings
              initialTiers={midmanProfile.feeTiers.map((t) => ({
                minAmountCentavos: t.minAmountCentavos,
                maxAmountCentavos: t.maxAmountCentavos,
                flatFeeCentavos: t.flatFeeCentavos,
                percentBps: t.percentBps,
              }))}
              initialDescription={midmanProfile.feeDescription}
            />
            <MidmanPaymentMethodsSettings
              userId={user.id}
              initialMethods={midmanProfile.paymentMethods.map((pm) => ({
                methodName: pm.methodName,
                accountName: pm.accountName,
                accountNumberMasked: pm.accountNumberMasked,
                qrCodeUrl: pm.qrCodeUrl,
                isActive: pm.isActive,
              }))}
            />
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">My Listings ({listings.length})</h2>
        {listings.length === 0 ? (
          <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            No listings yet.
          </div>
        ) : (
          <div className="space-y-3">
            {listings.map((item) => (
              <DashboardListingRow key={item.id} listing={item} />
            ))}
          </div>
        )}
      </div>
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
