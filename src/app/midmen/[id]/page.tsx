import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Gamepad2, ShieldCheck, Star, Wallet } from "lucide-react";
import { getMidmanById } from "@/services/midman.service";
import { getGameConfig } from "@/lib/constants/games";
import { summarizePaymentChannels } from "@/lib/constants/payment-brands";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { ChatAvatar } from "@/components/messaging/chat-avatar";
import { MidmanVouchesCard } from "@/components/midman/midman-vouches-card";
import { SocialBrandIcon } from "@/components/midman/social-brand-icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function MidmanProfileContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const mm = await getMidmanById(id);
  if (!mm) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <Link href="/midmen" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />Back to Available Midman
      </Link>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <ChatAvatar id={mm.userId} name={mm.displayName} avatarUrl={mm.user.profile?.avatarUrl ?? null} />
              <div>
                <h1 className="flex items-center gap-1.5 text-xl font-bold tracking-tight">
                  {mm.displayName}
                  <ShieldCheck className="h-5 w-5 text-emerald-500" />
                </h1>
                <p className="text-sm text-muted-foreground">@{mm.user.profile?.username ?? "midman"}</p>
              </div>
            </div>
            <Badge variant={mm.availabilityStatus === "AVAILABLE" ? "default" : "secondary"}>
              {mm.availabilityStatus}
            </Badge>
          </div>

          {mm.bio && <p className="text-sm text-muted-foreground">{mm.bio}</p>}

          {(mm.supportedGames ?? []).length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Gamepad2 className="h-4 w-4 text-muted-foreground" />
              {(mm.supportedGames ?? []).map((g) => (
                <Badge key={g} variant="secondary" className="text-xs">
                  {getGameConfig(g).label}
                </Badge>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {Number(mm.ratingAverage).toFixed(2)}
            </span>
            <span className="text-muted-foreground">{mm.completedCount} completed trades</span>
            <span className="text-muted-foreground">{mm.reviews.length} recent vouches</span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">Fees</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {mm.feeTiers.length > 0 ? (
              mm.feeTiers.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-2 text-xs">
                  <span className="text-muted-foreground">
                    {t.maxAmountCentavos === null
                      ? `${formatPhpFromCentavos(t.minAmountCentavos)}+`
                      : `${formatPhpFromCentavos(t.minAmountCentavos)} to ${formatPhpFromCentavos(t.maxAmountCentavos)}`}
                  </span>
                  <span className="font-semibold text-cta">
                    {t.percentBps && t.percentBps > 0 ? `${t.percentBps / 100}%` : formatPhpFromCentavos(t.flatFeeCentavos ?? 0)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">{mm.feeDescription}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-1.5 text-base">
              <Wallet className="h-4 w-4" />Payment Methods &amp; Socials
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-1.5">
              {mm.paymentMethods.length > 0 ? (
                summarizePaymentChannels(mm.paymentMethods).map((channel) => (
                  <Badge key={channel} variant="outline" className="justify-center py-1 font-normal">
                    {channel}
                  </Badge>
                ))
              ) : (
                <span className="col-span-2 text-muted-foreground">No payment methods listed yet.</span>
              )}
            </div>
            {mm.socials.length > 0 && (
              <div className="space-y-1.5 border-t pt-3">
                <p className="font-medium text-foreground">Social Links</p>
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
          </CardContent>
        </Card>
      </div>

      <div id="vouches">
        <MidmanVouchesCard
          reviews={mm.reviews.map((rev) => ({
            id: rev.id,
            rating: rev.rating,
            comment: rev.comment,
            vouchSlug: rev.vouchSlug,
            reviewerName: rev.reviewer.profile?.displayName ?? rev.reviewer.profile?.username ?? "Buyer",
          }))}
        />
      </div>
    </div>
  );
}

export default function MidmanProfilePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-8"><div className="h-96 animate-pulse rounded-xl bg-muted" /></div>}>
      <MidmanProfileContent params={params} />
    </Suspense>
  );
}
