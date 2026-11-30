import { Suspense } from "react";
import Link from "next/link";
import { PlusCircle, ShieldCheck, Store } from "lucide-react";
import { GAME_LIST } from "@/lib/constants/games";
import { Button } from "@/components/ui/button";
import { HomeListings } from "@/components/home/home-listings";
import { HomeMidmen } from "@/components/home/home-midmen";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-6 sm:px-6">
      <section className="rounded-2xl border bg-card p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                All In One Gaming Marketplace
              </h1>
              <p className="text-sm text-muted-foreground">
                Buy and sell gaming accounts safely with verified midman coordination.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {GAME_LIST.map((g) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={g.value}
                  src={g.logoPath}
                  alt={g.label}
                  title={g.available ? g.label : `${g.label} (Unavailable)`}
                  className={cn(
                    "h-11 w-11 rounded-xl border shadow-xs",
                    !g.available && "opacity-45 grayscale",
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link href="/marketplace">
              <Button className="gap-2 rounded-xl">
                <Store className="h-4 w-4" />
                Browse Marketplace
              </Button>
            </Link>
            <Link href="/listings/new">
              <Button variant="outline" className="gap-2 rounded-xl">
                <PlusCircle className="h-4 w-4" />
                Sell Listing
              </Button>
            </Link>
            <Link href="/midmen">
              <Button variant="outline" className="gap-2 rounded-xl">
                <ShieldCheck className="h-4 w-4" />
                Midman
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="grid gap-5 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-card" />
            ))}
          </div>
        }
      >
        <HomeListings />
      </Suspense>

      <Suspense
        fallback={
          <div className="grid gap-5 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-card" />
            ))}
          </div>
        }
      >
        <HomeMidmen />
      </Suspense>
    </div>
  );
}
