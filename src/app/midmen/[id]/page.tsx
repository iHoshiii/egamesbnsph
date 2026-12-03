import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Gamepad2, ShieldCheck, Star } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getMidmanById } from "@/services/midman.service";
import { getEligibleTransactionsForMidmanVouch } from "@/services/review.service";
import { getGameConfig } from "@/lib/constants/games";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { ChatAvatar } from "@/components/messaging/chat-avatar";
import { MidmanPaymentSocialsCard } from "@/components/midman/midman-payment-socials-card";
import { MidmanVouchesCard } from "@/components/midman/midman-vouches-card";
import { ReportMidmanDialog } from "@/components/midman/report-midman-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function MidmanProfileContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const [mm, currentUser] = await Promise.all([
    getMidmanById(id),
    getCurrentSessionUser(),
  ]);
  if (!mm) notFound();

  const eligibleTransactions =
    currentUser && currentUser.id !== mm.userId
      ? await getEligibleTransactionsForMidmanVouch(mm.id, currentUser.id)
      : [];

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
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={mm.availabilityStatus === "AVAILABLE" ? "default" : "secondary"}>
                {mm.availabilityStatus}
              </Badge>
              {currentUser && currentUser.id !== mm.userId && (
                <ReportMidmanDialog
                  currentUserId={currentUser.id}
                  midmanUserId={mm.userId}
                  midmanName={mm.displayName}
                />
              )}
            </div>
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

        <MidmanPaymentSocialsCard paymentMethods={mm.paymentMethods} socials={mm.socials} />
      </div>

      <div id="vouches">
        <MidmanVouchesCard
          midmanName={mm.displayName}
          eligibleTransactions={eligibleTransactions}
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
