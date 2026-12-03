import { Suspense } from "react";
import Link from "next/link";
import { Handshake, PlusCircle, Store } from "lucide-react";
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
                Buy and sell gaming accounts safely with midman coordination.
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

          <div className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:gap-2.5">
            <Link href="/marketplace" className="min-w-0">
              <Button className="h-9 w-full gap-1 rounded-xl px-2 text-[10px] sm:h-10 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm">
                <Store className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="truncate">Marketplace</span>
              </Button>
            </Link>
            <Link href="/listings/new" className="min-w-0">
              <Button variant="outline" className="h-9 w-full gap-1 rounded-xl px-2 text-[10px] sm:h-10 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm">
                <PlusCircle className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="truncate">Sell Listing</span>
              </Button>
            </Link>
            <Link href="/midmen" className="min-w-0">
              <Button variant="outline" className="h-9 w-full gap-1 rounded-xl px-2 text-[10px] sm:h-10 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm">
                <Handshake className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="truncate">Midman</span>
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
