import { Suspense } from "react";
import { connection } from "next/server";
import { BadgeCheck, Gamepad2, Star, ExternalLink, Wallet } from "lucide-react";
import { getVerifiedMidmen } from "@/services/midman.service";
import { getGameConfig } from "@/lib/constants/games";
import { summarizePaymentChannels } from "@/lib/constants/payment-brands";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatFeeTierLine } from "@/lib/utils/midman-fee";
import { Badge } from "@/components/ui/badge";
import { MidmanViewProfileButton } from "@/components/midman/midman-view-profile-button";
import { SocialBrandIcon } from "@/components/midman/social-brand-icon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

async function MidmenDirectoryContent() {
  await connection();
  const midmen = await getVerifiedMidmen();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Available Midman</h1>
      </div>

      {midmen.length === 0 ? (
        <div className="rounded-xl border border-dashed py-16 text-center text-sm text-muted-foreground">
          No midman accounts are currently listed.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {midmen.map((mm) => (
            <Card key={mm.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="flex items-center gap-1.5 text-lg">
                      <span className="truncate">{mm.displayName}</span>
                      <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                    </CardTitle>
                    <CardDescription className="truncate">
                      @{mm.user.profile?.username ?? "midman"}
                    </CardDescription>
                  </div>
                  <Badge
                    className="shrink-0"
                    variant={
                      mm.availabilityStatus === "AVAILABLE"
                        ? "default"
                        : "secondary"
                    }
                  >
                    {mm.availabilityStatus}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="flex-1 space-y-4 text-sm">
                {(mm.supportedGames ?? []).length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Gamepad2 className="h-3.5 w-3.5 text-muted-foreground" />
                    {(mm.supportedGames ?? []).map((g) => (
                      <Badge key={g} variant="secondary" className="text-[11px] font-normal">
                        {getGameConfig(g).label}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1 font-medium">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {Number(mm.ratingAverage).toFixed(2)}
                  </span>
                  <span className="text-muted-foreground">
                    {mm.completedCount} completed trades
                  </span>
                </div>

                <div className="rounded-lg bg-muted/60 p-3 text-xs">
                  <p className="font-medium text-foreground">Midman Fees</p>
                  {mm.feeTiers.length > 0 ? (
                    <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] text-muted-foreground">
                      {mm.feeTiers.map((t) => (
                        <li key={t.id} className="truncate">{formatFeeTierLine(t)}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-0.5 text-muted-foreground">{mm.feeDescription}</p>
                  )}
                  <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 border-t border-border/60 pt-2 font-mono text-[11px] text-muted-foreground">
                    <span>Swap = {formatPhpFromCentavos(mm.swapFeeCentavos)}</span>
                    <span>Swap+Cash = {formatPhpFromCentavos(mm.swapFeeCentavos)} + 50% Buy fee</span>
                  </div>
                </div>

                {mm.paymentMethods.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-1.5 text-xs font-medium">
                      <Wallet className="h-3.5 w-3.5" />
                      Payment Methods
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {summarizePaymentChannels(mm.paymentMethods).map((channel) => (
                        <Badge key={channel} variant="outline" className="justify-center py-1 text-xs font-normal">
                          {channel}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {mm.socials.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-xs font-medium">Social Links</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {mm.socials.map((s) => (
                        <a
                          key={s.id}
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-foreground hover:border-cta"
                        >
                          <SocialBrandIcon platform={s.platform} size="sm" />
                          <span className="truncate">{s.handle || s.platform}</span>
                          <ExternalLink className="ml-auto h-3 w-3 shrink-0 text-muted-foreground" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                <div className="pt-2">
                  <MidmanViewProfileButton midmanId={mm.id} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MidmenPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="h-96 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <MidmenDirectoryContent />
    </Suspense>
  );
}
